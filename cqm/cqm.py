"""
CQM integration: load test summary, prepare automation_run data, push to CQM DB via SSH.
Used by run_tests_with_reporting.py after test execution.
"""
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import pytz

from .dbhelper import DBHelper
from .env_vars import (
    cqm_timezone,
    resolve_commit_id,
    resolve_component_raw,
    resolve_db_host,
    resolve_db_name,
    resolve_db_password,
    resolve_db_port,
    resolve_db_user,
    resolve_ssh_host,
    resolve_ssh_pem_path,
    resolve_ssh_user,
)


def convert_to_pk_time(dt) -> str:
    """Convert instant to ``CQM_TIMEZONE`` (.env) wall-clock string (no offset suffix)."""
    pk = cqm_timezone()
    if isinstance(dt, (int, float)):
        utc = datetime.fromtimestamp(float(dt), tz=timezone.utc)
        return utc.astimezone(pk).strftime("%Y-%m-%d %H:%M:%S")
    if isinstance(dt, str):
        text = dt.strip()
        if text.endswith("Z"):
            utc = datetime.fromisoformat(text.replace("Z", "+00:00")).astimezone(timezone.utc)
            return utc.astimezone(pk).strftime("%Y-%m-%d %H:%M:%S")
        try:
            core = text.split(".")[0]
            parsed = datetime.strptime(core[:19], "%Y-%m-%d %H:%M:%S") if len(core) >= 19 else datetime.strptime(core[:10], "%Y-%m-%d")
        except ValueError as exc:
            raise ValueError(f"CQM: unparseable datetime string {text!r}") from exc
        if parsed.tzinfo is None:
            parsed = pytz.UTC.localize(parsed)
        return parsed.astimezone(pk).strftime("%Y-%m-%d %H:%M:%S")
    if isinstance(dt, datetime):
        if dt.tzinfo is None:
            dt = pytz.UTC.localize(dt)
        return dt.astimezone(pk).strftime("%Y-%m-%d %H:%M:%S")
    raise TypeError(f"CQM: unsupported time value {type(dt)!r}")


def call_phase_epoch_seconds(raw: Any) -> Optional[float]:
    """Unix seconds (UTC) for pytest-json-report ``setup``/``call``/``teardown`` ``start`` fields, if known."""
    if isinstance(raw, (int, float)):
        return float(raw)
    if isinstance(raw, str) and raw.strip().endswith("Z"):
        return datetime.fromisoformat(raw.strip().replace("Z", "+00:00")).timestamp()
    return None


def extract_test_case_id(text: Optional[str]) -> Optional[str]:
    """Extract test case ID (CC-Txxx) from text if present."""
    if not text:
        return None
    match = re.search(r"'testCaseKey': '(CC-T\d+)'", text)
    if match:
        return match.group(1)
    match = re.search(r"testCaseKey=CC-T\d+", text)
    if match:
        return match.group(0).split("=")[1]
    match = re.search(r"CC-T\d+", text)
    if match:
        return match.group(0)
    return None


def load_summary_from_file(json_path: str) -> Optional[Dict[str, int]]:
    """
    Load test summary from summary.json or test_summary.json.
    Accepts both: top-level {passed, failed, total, skipped} or nested data['summary'].
    """
    try:
        with open(json_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        summary = data.get("summary", data) if isinstance(data, dict) else {}
        if not summary:
            return None
        return {
            "passed": int(summary.get("passed", 0)),
            "failed": int(summary.get("failed", 0)),
            "total": int(summary.get("total", summary.get("collected", 0))),
            "skipped": int(summary.get("skipped", 0)),
        }
    except Exception as e:
        print("Failed to load test summary: %s" % e)
        return None


def prepare_db_data(
    summary: dict,
    component_id: Any,
    commit_id: str,
    execution_date: Optional[str] = None,
    duration_str: Optional[str] = None,
) -> dict:
    """
    Build automation_run row from summary and optional date/duration.

    When ``execution_date`` is passed (e.g. from ``post_pytest_reporting``), it must be a
    **naive wall-clock string in ``CQM_TIMEZONE``** (not UTC), matching how the JSON report
    ``created`` epoch is converted before calling this function.
    """
    pk_tz = cqm_timezone()
    now = datetime.now(pk_tz)

    if execution_date and duration_str:
        try:
            end_dt = datetime.strptime(execution_date[:19], "%Y-%m-%d %H:%M:%S")
            if end_dt.tzinfo is None:
                end_dt = pk_tz.localize(end_dt)
            secs = float(re.sub(r"[^\d.]", "", duration_str) or "0")
            start_dt = end_dt - timedelta(seconds=secs)
            execution_end_time = end_dt.strftime("%Y-%m-%d %H:%M:%S")
            execution_start_time = start_dt.strftime("%Y-%m-%d %H:%M:%S")
            executed_at = execution_end_time
        except Exception:
            execution_end_time = now.strftime("%Y-%m-%d %H:%M:%S")
            execution_start_time = (now - timedelta(minutes=5)).strftime("%Y-%m-%d %H:%M:%S")
            executed_at = execution_end_time
    else:
        execution_end_time = now.strftime("%Y-%m-%d %H:%M:%S")
        execution_start_time = (now - timedelta(minutes=5)).strftime("%Y-%m-%d %H:%M:%S")
        executed_at = execution_end_time

    return {
        "component_id": component_id,
        "master_branch_commit_id": commit_id,
        "total_test_cases": summary.get("total", 0),
        "total_test_passed": summary.get("passed", 0),
        "total_test_failed": summary.get("failed", 0),
        "total_test_skipped": summary.get("skipped", 0),
        "execution_start_time": execution_start_time,
        "execution_end_time": execution_end_time,
        "executed_at": executed_at,
    }


def fetch_test_details(json_path: str, executed_at: Optional[str] = None) -> List[dict]:
    """
    Parse pytest-json-report test_summary.json into list of test case details.
    Uses nodeid / test name as test_case_id when no CC-T id is found so no rows are skipped.
    """
    try:
        with open(json_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except (FileNotFoundError, json.JSONDecodeError) as e:
        print("Test summary file error: %s" % e)
        return []

    tests = data.get("tests", [])
    test_details = []
    for test in tests:
        nodeid = test.get("nodeid", "")
        parts = nodeid.split("::")
        test_name = parts[-1] if parts else nodeid or "unknown"

        test_case = {
            "test_case_id": None,
            "test_case_name": test_name,
            "test_case_status": test.get("outcome", "unknown"),
            "failure_reason": "",
            "test_start_time": executed_at,
            "test_end_time": executed_at,
            "recorded_at": executed_at,
        }

        if "call" in test:
            call = test["call"]
            if "stdout" in call:
                test_case["test_case_id"] = extract_test_case_id(call["stdout"])
            start_raw = call.get("start")
            duration_sec = call.get("duration")
            if start_raw is not None:
                try:
                    epoch = call_phase_epoch_seconds(start_raw)
                    if epoch is not None:
                        wall_start = convert_to_pk_time(epoch)
                        test_case["test_start_time"] = wall_start
                        if duration_sec is not None:
                            end_wall = convert_to_pk_time(epoch + float(duration_sec))
                            test_case["test_end_time"] = end_wall
                            test_case["recorded_at"] = end_wall
                        else:
                            test_case["test_end_time"] = wall_start
                            test_case["recorded_at"] = wall_start
                    else:
                        wall = convert_to_pk_time(start_raw)
                        test_case["test_start_time"] = wall
                        test_case["test_end_time"] = wall
                        test_case["recorded_at"] = wall
                except (TypeError, ValueError, OSError):
                    pass
        if not test_case["test_case_id"]:
            test_case["test_case_id"] = extract_test_case_id(test_name) or test_name
        # Ensure NOT NULL columns have a value (DB may require test_start_time, test_end_time)
        if not test_case["test_start_time"] and executed_at:
            test_case["test_start_time"] = executed_at
        if not test_case["test_end_time"] and executed_at:
            test_case["test_end_time"] = executed_at
        if not test_case["recorded_at"] and executed_at:
            test_case["recorded_at"] = executed_at

        if test.get("outcome") == "failed" and "call" in test:
            call = test["call"]
            if "crash" in call and isinstance(call["crash"], dict):
                test_case["failure_reason"] = call["crash"].get("message", "")
            elif "longrepr" in call:
                test_case["failure_reason"] = str(call["longrepr"])

        test_details.append(test_case)
    return test_details


def push_to_cqm(
    config_dict: dict,
    summary: dict,
    test_summary_path: str,
    component_id: Any,
    commit_id: str,
) -> bool:
    """
    Insert automation run and test executions into CQM database.
    config_dict: merged SSH_Database + database for DBHelper.
    summary: from load_summary() (reports/summary.json) with keys total, passed, failed, skipped, date, duration.
    test_summary_path: path to reports/test_summary.json for per-test details.
    Returns True if both automation_run and test executions were inserted.
    """
    summary_counts = {
        "total": summary.get("total", 0),
        "passed": summary.get("passed", 0),
        "failed": summary.get("failed", 0),
        "skipped": summary.get("skipped", 0),
    }
    db_data = prepare_db_data(
        summary_counts,
        component_id,
        commit_id,
        execution_date=summary.get("date"),
        duration_str=summary.get("duration"),
    )
    db = DBHelper(config_dict)
    try:
        db.connect()
        automation_run_id = db.insert_automation_run(db_data)
        executed_at = db_data.get("executed_at")
        test_details = fetch_test_details(test_summary_path, executed_at=executed_at)
        if test_details:
            db.insert_test_executions(test_details, automation_run_id)
        return True
    except Exception as e:
        print("CQM push failed: %s" % e)
        return False
    finally:
        db.close()


def push_from_config(summary: dict, project_root: Path, reports_dir: Path) -> bool:
    """
    Push test run and per-test execution to CQM database using .env.

    SSH: ``SSH_HOST`` / ``SSH_USER`` / ``SSH_PEM_PATH`` | ``SSH_KEY_PATH`` | ``SONAR_SSH_*`` fallbacks.
    Component: ``COMPONENT_KEY`` or ``COMPONENT_ID``. Commit: ``COMMIT_ID`` or legacy keys.
    Timezone for timestamps: ``CQM_TIMEZONE``.
    """
    component_raw = resolve_component_raw()
    commit_id = resolve_commit_id()
    if not component_raw:
        print("Skipping CQM: set COMPONENT_ID or COMPONENT_KEY in .env.")
        return False

    ssh_host = resolve_ssh_host()
    ssh_user = resolve_ssh_user()
    db_host = resolve_db_host()
    db_user = resolve_db_user()
    db_name = resolve_db_name()
    db_pass = resolve_db_password()
    db_port = resolve_db_port()

    if not ssh_host or not db_host:
        print("Skipping CQM: SSH_HOST (or SONAR_SSH_HOST) and DB_HOST (or MYSQL_HOST) must be set in .env.")
        return False
    if not ssh_user:
        print("Skipping CQM: SSH_USER (or SONAR_SSH_USER) must be set in .env.")
        return False

    pem_path = resolve_ssh_pem_path(project_root).strip()
    if not pem_path:
        print("Skipping CQM: set SSH_KEY_PATH, SSH_PEM_PATH, or SONAR_SSH_PEM_PATH to the bastion private key.")
        return False
    if not Path(pem_path).is_file():
        print(
            "Skipping CQM: SSH key file not found at resolved path "
            f"{pem_path!r} (paths relative to repo root)."
        )
        return False

    missing_db = [n for n, v in (("DB_USER|MYSQL_USER", db_user), ("DB_NAME|MYSQL_DATABASE", db_name)) if not v]
    if missing_db:
        print(
            "Skipping CQM: missing "
            + ", ".join(missing_db)
            + " — set DB_USER / MYSQL_USER and DB_NAME / MYSQL_DATABASE in .env."
        )
        return False

    component_value = (
        int(component_raw) if str(component_raw).isdigit() else component_raw
    )

    config_dict = {
        "ssh_host": ssh_host,
        "ssh_user": ssh_user,
        "ssh_pkey": pem_path,
        "db_host": db_host,
        "db_port": db_port,
        "db_user": db_user,
        "db_pass": db_pass,
        "db_name": db_name,
    }
    test_summary_path = str(reports_dir / "test_summary.json")
    if not Path(test_summary_path).exists():
        print("Skipping CQM: reports/test_summary.json not found.")
        return False
    try:
        ok = push_to_cqm(
            config_dict=config_dict,
            summary=summary,
            test_summary_path=test_summary_path,
            component_id=component_value,
            commit_id=commit_id,
        )
        if ok:
            print("[LOG] CQM: test execution pushed to CQM database.")
        return ok
    except Exception as e:
        print("CQM error: %s" % e)
        return False
