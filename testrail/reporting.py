"""
Create TestRail run and add results from .env and summary. Used by run_tests_with_reporting.py.
"""
import os
from datetime import datetime
from zoneinfo import ZoneInfo

from .testrail_client import TestRailClient


def _local_tz_for_run_name() -> tuple[ZoneInfo, str]:
    """Wall-clock zone for the stamp; uses ``CQM_TIMEZONE`` (same as CQM), default Asia/Karachi."""
    raw = (os.environ.get("CQM_TIMEZONE") or "Asia/Karachi").strip()
    try:
        return ZoneInfo(raw), raw
    except Exception:
        fallback = "Asia/Karachi"
        return ZoneInfo(fallback), fallback


def _run_name_with_timestamp(summary: dict) -> str:
    """Base name from env or summary, plus local-time suffix so each run is unique in TestRail."""
    base = (
        os.environ.get("TESTRAIL_RUN_NAME")
        or f"{summary.get('suite_name', 'API')} - {summary.get('date', '')}"
    ).strip()
    tz, zone_name = _local_tz_for_run_name()
    stamp = datetime.now(tz).strftime("%Y-%m-%d %H:%M:%S") + f" ({zone_name})"
    return f"{base} [{stamp}]" if base else f"Automated run [{stamp}]"


def create_run_and_add_results(summary: dict) -> bool:
    """
    Create TestRail run using case IDs from test annotations (@pytest.mark.testrail(case_id=...)),
    then add results from summary["results"]. All config from TESTRAIL_* env vars (.env).
    summary: dict from reports/summary.json (must include "results" from conftest).
    Returns True if run was created and results updated.
    """
    project_name = (os.environ.get("TESTRAIL_PROJECT_NAME") or "").strip()
    if not project_name:
        print("Skipping TestRail: TESTRAIL_PROJECT_NAME not set in .env.")
        return False
    results = summary.get("results") or []
    seen = set()
    case_ids = []
    for r in results:
        cid = r.get("case_id")
        if cid is None or cid == 0:
            continue
        cid = int(cid)
        if cid not in seen:
            seen.add(cid)
            case_ids.append(cid)
    if not case_ids:
        print("TestRail: no case_ids from test annotations (@pytest.mark.testrail(case_id=N)); skipping run creation.")
        return False
    try:
        config = {
            "base_url": os.environ.get("TESTRAIL_BASE_URL") or os.environ.get("TESTRAIL_URL"),
            "username": os.environ.get("TESTRAIL_USERNAME"),
            "api_key": os.environ.get("TESTRAIL_API_KEY") or os.environ.get("TESTRAIL_PASSWORD"),
        }
        client = TestRailClient(config=config)
        run_name = _run_name_with_timestamp(summary)
        run_description = (os.environ.get("TESTRAIL_RUN_DESCRIPTION") or "").strip()
        suite_id_str = (os.environ.get("TESTRAIL_SUITE_ID") or "").strip() or None
        suite_id = int(suite_id_str) if suite_id_str else None
        run = client.create_test_run(
            project_name=project_name,
            test_case_ids=case_ids,
            suite_id=suite_id,
            name=run_name,
            description=run_description or None,
        )
        if run:
            run_id = run.get("id")
            run_name_val = run.get("name", run_name)
            print(f"TestRail run created: {run_id}")
            print(f"[LOG] TestRail cycle created successfully — run_id={run_id}, name={run_name_val!r}")
            if results and run.get("id"):
                payload = []
                for r in results:
                    cid = r.get("case_id")
                    if cid is None:
                        continue
                    payload.append({
                        "case_id": int(cid),
                        "status_id": int(r.get("status_id", r.get("status", 5))),
                        "comment": r.get("comment", ""),
                        "elapsed": r.get("elapsed"),
                    })
                if payload:
                    client.update_test_case_status_batch(run["id"], payload)
            return True
        return False
    except Exception as e:
        print(f"TestRail error: {e}")
        return False
