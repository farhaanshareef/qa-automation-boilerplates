#!/usr/bin/env python3
"""
After pytest with:
  pytest ... --json-report --json-report-file=reports/test_summary.json

Push results to TestRail (uses ``results`` + markers / hook-enriched JSON) and CQM (uses summary counts).

Loads repo root ``.env``. Requires ``reports/test_summary.json`` to exist.
"""
from __future__ import annotations

import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from dotenv import load_dotenv

_ROOT = Path(__file__).resolve().parents[1]
_REPORT_JSON = _ROOT / "reports" / "test_summary.json"


def _cqm_timezone():
    """IANA zone from ``CQM_TIMEZONE`` (must match ``cqm/env_vars.py`` semantics)."""
    name = (os.environ.get("CQM_TIMEZONE") or "Asia/Karachi").strip()
    try:
        return ZoneInfo(name)
    except ZoneInfoNotFoundError:
        return ZoneInfo("Asia/Karachi")


def _suite_end_wall_time(created_epoch: float) -> str:
    """Run end time as naive wall clock in ``CQM_TIMEZONE`` (for ``prepare_db_data``)."""
    tz = _cqm_timezone()
    return (
        datetime.fromtimestamp(float(created_epoch), tz=timezone.utc)
        .astimezone(tz)
        .strftime("%Y-%m-%d %H:%M:%S")
    )


def _summary_for_cqm(data: dict) -> dict:
    sm = data.get("summary") or {}
    created = data.get("created")
    duration_sec = data.get("duration")
    date_str = ""
    if isinstance(created, (int, float)):
        # Must be Pakistan (CQM_TIMEZONE) wall time; prepare_db_data localizes this as local.
        date_str = _suite_end_wall_time(float(created))
    duration_str = f"{float(duration_sec or 0)}s"
    total = sm.get("total")
    if total is None:
        total = sm.get("collected", 0)
    return {
        "passed": int(sm.get("passed", 0)),
        "failed": int(sm.get("failed", 0)),
        "skipped": int(sm.get("skipped", 0)),
        "total": int(total or 0),
        "date": date_str,
        "duration": duration_str,
    }


def main() -> int:
    # Repo `.env` must win here so edits to TESTRAIL_* apply after stale shell exports.
    load_dotenv(_ROOT / ".env", override=True)
    if not _REPORT_JSON.is_file():
        print(f"Missing report file: {_REPORT_JSON}")
        print("Run pytest with: --json-report --json-report-file=reports/test_summary.json")
        return 1

    with _REPORT_JSON.open(encoding="utf-8") as fh:
        data = json.load(fh)

    sys.path.insert(0, str(_ROOT))

    try:
        from testrail.reporting import create_run_and_add_results

        create_run_and_add_results(data)
    except Exception as exc:
        print(f"TestRail reporting failed: {exc}")
        return 1

    try:
        from cqm.cqm import push_from_config

        summary = _summary_for_cqm(data)
        ok = push_from_config(summary, _ROOT, _ROOT / "reports")
        if not ok:
            print(
                "[LOG] CQM push skipped or failed "
                "(check COMPONENT_KEY/COMPONENT_ID, COMMIT_ID, SSH_HOST/SONAR_SSH_HOST, SSH_USER, "
                "SSH_KEY_PATH/SONAR_SSH_PEM_PATH, DB_* in .env)."
            )
    except Exception as exc:
        print(f"CQM reporting failed: {exc}")
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
