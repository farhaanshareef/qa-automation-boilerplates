"""End-to-end TestRail orchestrator.

Python equivalent of ``automation/api-js/scripts/testrail-execute.cjs``.

Steps in order:

1. ``testrail_import``      — sync TestRail cases from ``testcases.md``.
2. ``testrail_create_run``  — create a fresh run that includes every active TC.
3. Delete the previous JUnit so the publish step cannot read stale XML.
4. Run pytest with TestRail (and optionally CQM) integration env vars set —
   the live ``conftest.py`` hook publishes results at session end.
5. ``testrail_publish_from_junit --from-execute`` — JUnit-based fallback in
   case the live hook silently no-op'd (e.g. xdist worker skew).
"""
from __future__ import annotations

import logging
import os
import pathlib
import subprocess
import sys
import time

from . import _bootstrap  # noqa: F401  (loads .env + sys.path)
from testrail.config import api_layer_root

logger = logging.getLogger("testrail.execute")

_API_ROOT = api_layer_root()
_REPORTS_DIR = _API_ROOT.parent / "reports"
_JUNIT_OUT = _REPORTS_DIR / "pytest-api-junit.xml"


def _run_strict(args: list[str], extra_env: dict[str, str] | None = None) -> None:
    status = _spawn_status(args, extra_env)
    if status != 0:
        sys.exit(status)


def _spawn_status(args: list[str], extra_env: dict[str, str] | None = None) -> int:
    env = os.environ.copy()
    if extra_env:
        env.update(extra_env)
    completed = subprocess.run(args, cwd=str(_API_ROOT), env=env, check=False)
    return completed.returncode


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(message)s")

    # 1. Import TestRail cases.
    _run_strict([sys.executable, "-m", "scripts.testrail_import"])

    # 2. Create the run.
    _run_strict([sys.executable, "-m", "scripts.testrail_create_run"])

    # 3. Drop any stale JUnit so the publish-from-junit fallback cannot read
    #    last run's results on the first retry tick.
    try:
        _JUNIT_OUT.unlink()
    except FileNotFoundError:
        pass
    except OSError as exc:
        logger.warning("Could not delete %s: %s", _JUNIT_OUT, exc)

    _REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    run_started_ms = int(time.time() * 1000)

    publish_env = {
        "TESTRAIL_INTEGRATION": "true",
        "PYTEST_TESTRAIL_PUBLISH": "1",
        "TESTRAIL_JUNIT_OUT": str(_JUNIT_OUT),
        "TESTRAIL_JUNIT_MIN_MTIME_MS": str(run_started_ms),
    }

    # 4. Run pytest. The conftest hook will live-publish at session end.
    pytest_status = _spawn_status(
        [sys.executable, "-m", "pytest", f"--junitxml={_JUNIT_OUT}"],
        extra_env=publish_env,
    )

    # 5. JUnit-based fallback (no-op if the live hook already published).
    publish_status = _spawn_status(
        [sys.executable, "-m", "scripts.testrail_publish_from_junit", "--from-execute"],
        extra_env=publish_env,
    )

    if publish_status != 0:
        return publish_status
    return 0 if pytest_status == 0 else pytest_status


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        logging.basicConfig(level=logging.INFO, format="%(message)s")
        logging.getLogger("testrail.execute").error(
            "[TestRail] Execute failed: %s", exc
        )
        sys.exit(1)
