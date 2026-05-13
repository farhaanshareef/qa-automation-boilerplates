"""End-to-end TestRail orchestrator.

Two flows, picked via the ``PUBLISH_MODE`` env var
(see :mod:`utils.publish_mode`):

* ``PUBLISH_MODE`` unset / ``live`` (default — today's behaviour):

  1. ``testrail_import``      — sync TestRail cases from ``testcases.md``.
  2. ``testrail_create_run``  — create a fresh run that includes every
     active TC. Run is created **before** pytest.
  3. Delete the previous JUnit so the publish step cannot read stale XML.
  4. Run pytest with TestRail (and optionally CQM) integration env vars
     set — the live ``conftest.py`` hook publishes results at session end.
  5. ``testrail_publish_from_junit --from-execute`` — JUnit-based fallback
     in case the live hook silently no-op'd (e.g. xdist worker skew).

* ``PUBLISH_MODE=report`` (new — deferred / report-driven):

  1. ``testrail_import``      — same as above.
  2. Delete the previous JUnit XML.
  3. Run pytest. Live conftest hook is **dormant**.
  4. ``testrail_create_run --from-junit`` — read the JUnit XML and create
     a TestRail run sized to the executed set (TC-IDs that actually ran).
  5. ``testrail_publish_from_junit --from-execute`` — publish results,
     filtered down to passed/failed/rate_limited only.
  6. ``cqm_publish_from_junit`` — same JUnit, same filter, into CQM.

  In report mode, anything not executed (skipped, untested, missing from
  the XML) stays Untested in TestRail and is not inserted into CQM.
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
from utils.publish_mode import is_report_mode, resolve_mode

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


def _drop_stale_junit() -> None:
    try:
        _JUNIT_OUT.unlink()
    except FileNotFoundError:
        pass
    except OSError as exc:
        logger.warning("Could not delete %s: %s", _JUNIT_OUT, exc)


def _build_publish_env(run_started_ms: int) -> dict[str, str]:
    return {
        "TESTRAIL_INTEGRATION": "true",
        "PYTEST_TESTRAIL_PUBLISH": "1",
        "TESTRAIL_JUNIT_OUT": str(_JUNIT_OUT),
        "TESTRAIL_JUNIT_MIN_MTIME_MS": str(run_started_ms),
    }


def _run_live_flow() -> int:
    """Today's behaviour — create run BEFORE pytest, live publish via hook."""
    # 1. Import TestRail cases.
    _run_strict([sys.executable, "-m", "scripts.testrail_import"])

    # 2. Create the run for every active TC-ID.
    _run_strict([sys.executable, "-m", "scripts.testrail_create_run"])

    # 3. Drop any stale JUnit so the publish-from-junit fallback cannot
    #    read last run's results on the first retry tick.
    _drop_stale_junit()
    _REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    run_started_ms = int(time.time() * 1000)
    publish_env = _build_publish_env(run_started_ms)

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


def _run_report_flow() -> int:
    """PUBLISH_MODE=report — pytest first, then create run from JUnit, then publish."""
    # 1. Import TestRail cases (identical to live mode).
    _run_strict([sys.executable, "-m", "scripts.testrail_import"])

    # 2. Drop any stale JUnit so the report-mode steps cannot read
    #    last run's XML by accident.
    _drop_stale_junit()
    _REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    run_started_ms = int(time.time() * 1000)
    publish_env = _build_publish_env(run_started_ms)

    # 3. Run pytest. Live conftest hook is DORMANT (sees PUBLISH_MODE=report
    #    and no-ops with a banner). The JUnit XML is the source of truth.
    pytest_status = _spawn_status(
        [sys.executable, "-m", "pytest", f"--junitxml={_JUNIT_OUT}"],
        extra_env=publish_env,
    )

    # 4. Create the TestRail run from the JUnit XML — only executed
    #    TC-IDs end up in the run. Refuses to create an empty run.
    create_status = _spawn_status(
        [sys.executable, "-m", "scripts.testrail_create_run", "--from-junit"],
        extra_env=publish_env,
    )
    if create_status != 0:
        logger.warning(
            "[TestRail] PUBLISH_MODE=report: create_run --from-junit "
            "exited %d; skipping publish step.",
            create_status,
        )
        # If pytest also failed, surface that exit code to CI; otherwise
        # surface the create-run failure so CI sees a non-zero exit.
        return pytest_status if pytest_status != 0 else create_status

    # 5. Publish to TestRail from the JUnit XML (passed/failed only).
    tr_publish_status = _spawn_status(
        [sys.executable, "-m", "scripts.testrail_publish_from_junit", "--from-execute"],
        extra_env=publish_env,
    )

    # 6. Publish to CQM from the same JUnit XML (passed/failed only).
    #    CQM is gated by CQM_INTEGRATION inside cqm_publish_from_junit; if
    #    it's off this step is a clean no-op, so it's safe to always call.
    cqm_publish_status = _spawn_status(
        [sys.executable, "-m", "scripts.cqm_publish_from_junit"],
        extra_env=publish_env,
    )

    if tr_publish_status != 0:
        return tr_publish_status
    if cqm_publish_status != 0:
        return cqm_publish_status
    return 0 if pytest_status == 0 else pytest_status


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    mode = resolve_mode()
    logger.info("[TestRail] PUBLISH_MODE=%s — running %s flow.", mode, mode)
    if is_report_mode():
        return _run_report_flow()
    return _run_live_flow()


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        logging.basicConfig(level=logging.INFO, format="%(message)s")
        logging.getLogger("testrail.execute").error(
            "[TestRail] Execute failed: %s", exc
        )
        sys.exit(1)
