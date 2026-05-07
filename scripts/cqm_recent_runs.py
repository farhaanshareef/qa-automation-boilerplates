"""Read-only CQM helper — list latest ``automation_run`` rows.

Run:  ``python scripts/cqm_recent_runs.py 15``
      ``python scripts/cqm_recent_runs.py 5 vend_eduseekr_platform_be``
      ``python scripts/cqm_recent_runs.py 376 5``        # numeric component id
"""

from __future__ import annotations

import datetime as dt
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from src.reporting.cqm.cqm_session import cqm_session  # noqa: E402


def _log(msg: str) -> None:
    sys.stderr.write(f"[cqmRecentRuns] {msg}\n")


def _pad(value, width: int) -> str:
    return ("<null>" if value is None else str(value)).ljust(width)


def _to_str(value) -> str:
    if value is None:
        return "<null>"
    if isinstance(value, dt.datetime):
        return value.strftime("%Y-%m-%d %H:%M:%S")
    return str(value)[:19]


def main() -> None:
    limit = 10
    component_filter: str | None = None
    for arg in sys.argv[1:]:
        if arg.isdigit():
            limit = max(1, min(200, int(arg)))
        else:
            component_filter = arg

    where = ""
    params: list = []
    if component_filter:
        if component_filter.isdigit():
            where = "WHERE rc.id = %s"
            params.append(int(component_filter))
        else:
            where = "WHERE rc.component_key = %s OR rc.venturedive_id = %s"
            params.extend([component_filter, component_filter])

    sql = (
        "SELECT ar.id, ar.component_id, rc.component_key, rc.venturedive_id, "
        "       ar.master_branch_commit_id AS commit_id, "
        "       ar.total_test_cases AS total, ar.total_test_passed AS passed, "
        "       ar.total_test_failed AS failed, ar.total_test_skipped AS skipped, "
        "       ar.execution_start_time, ar.execution_end_time, ar.executed_at "
        "FROM automation_run ar JOIN repo_component rc ON rc.id = ar.component_id "
        f"{where} ORDER BY ar.id DESC LIMIT {limit}"
    )

    with cqm_session() as (conn, _port):
        with conn.cursor() as cursor:
            cursor.execute(sql, tuple(params))
            rows = cursor.fetchall()

    suffix = f" for '{component_filter}'" if component_filter else ""
    _log(f"Latest {limit} automation_run row(s){suffix}:")
    _log(
        f"  {_pad('id', 7)} | {_pad('component_key', 35)} | {_pad('commit_id', 25)} | "
        f"{_pad('total', 5)} | {_pad('pass', 5)} | {_pad('fail', 5)} | {_pad('skip', 5)} | "
        f"{_pad('exec_start', 19)} | {_pad('executed_at', 19)}"
    )
    _log(f"  {'-' * 170}")
    for row in rows:
        _log(
            f"  {_pad(row['id'], 7)} | {_pad(row['component_key'], 35)} | "
            f"{_pad((row['commit_id'] or '')[:25], 25)} | "
            f"{_pad(row['total'], 5)} | {_pad(row['passed'], 5)} | {_pad(row['failed'], 5)} | {_pad(row['skipped'], 5)} | "
            f"{_pad(_to_str(row['execution_start_time']), 19)} | {_pad(_to_str(row['executed_at']), 19)}"
        )
    _log(f"{len(rows)} row(s).")


if __name__ == "__main__":
    try:
        main()
    except Exception as err:  # noqa: BLE001
        sys.stderr.write(f"[cqmRecentRuns] FAILED: {err}\n")
        sys.exit(1)
