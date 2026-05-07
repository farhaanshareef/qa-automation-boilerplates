"""Standalone CQM smoke — insert one fake automation_run + one test_case_execution row.

Useful for verifying connectivity (AWS / SSH / MySQL) without waiting for a
full Appium run. Uses the same routing precedence as the in-test CqmPlugin.

Run:  ``python scripts/cqm_smoke_test.py``
"""

from __future__ import annotations

import datetime as dt
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from src.reporting.cqm import cqm_db  # noqa: E402
from src.reporting.cqm.cqm_session import cqm_session  # noqa: E402
from src.reporting.env_loader import env  # noqa: E402


def _log(msg: str) -> None:
    sys.stderr.write(f"[cqmSmokeTest] {msg}\n")


def main() -> None:
    component_key = (
        env("COMPONENT_KEY")
        or env("COMPONENT_KEY_MOBILE")
        or env("COMPONENT_KEY_API")
        or env("COMPONENT_KEY_UI")
    )
    if not component_key:
        raise SystemExit("COMPONENT_KEY is not set in .env.")

    _log("================ CQM SMOKE TEST ================")
    started = dt.datetime.now()
    with cqm_session() as (conn, _port):
        component_id = cqm_db.resolve_component_id(conn, component_key)
        _log(f"Resolved COMPONENT_KEY '{component_key}' -> component_id={component_id}")
        commit_id = cqm_db.resolve_commit_id()

        finished = dt.datetime.now()
        run_id = cqm_db.insert_automation_run(
            conn,
            component_id=component_id,
            commit_id=commit_id,
            total=1, passed=1, failed=0, skipped=0,
            started_at=started,
            finished_at=finished,
        )
        _log(f"INSERT automation_run -> id={run_id}")
        rows = [{
            "name": "cqm-smoke-test",
            "status": cqm_db.STATUS_PASS,
            "duration_ms": int((finished - started).total_seconds() * 1000),
            "error_message": None,
            "executed_at": finished,
        }]
        inserted = cqm_db.insert_test_case_executions(conn, run_id, rows)
        conn.commit()
        _log(f"INSERT test_case_execution -> rows={inserted}")
        _log(f"SUCCESS — automation_run id={run_id} (component_id={component_id}, commit={commit_id}).")
        _log("Verify with:")
        _log(
            "  SELECT ar.id, ar.component_id, rc.component_key, rc.venturedive_id, ar.master_branch_commit_id "
            f"FROM automation_run ar JOIN repo_component rc ON rc.id = ar.component_id WHERE ar.id = {run_id};"
        )
    _log("================================================")


if __name__ == "__main__":
    try:
        main()
    except Exception as err:  # noqa: BLE001
        sys.stderr.write(f"[cqmSmokeTest] FAILED: {err}\n")
        sys.exit(1)
