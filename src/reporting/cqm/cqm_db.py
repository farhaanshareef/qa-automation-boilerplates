"""SQL helpers — schema + per-row builders for ``automation_run`` and ``test_case_execution``.

This module is the single place to change if the CQM schema ever drifts. Both
``aws_cqm_publisher`` and ``direct_cqm_publisher`` route through here.
"""

from __future__ import annotations

import datetime as dt
import os
import shutil
import subprocess
from typing import Iterable

import pymysql

from src.reporting.env_loader import env
from src.utilities.logger import log

# Status ids — match BE-Automation's CQM contract.
STATUS_PASS = "PASS"
STATUS_FAIL = "FAIL"
STATUS_SKIP = "SKIP"


def open_connection(
    *,
    host: str,
    port: int,
    user: str,
    password: str,
    database: str,
    connect_timeout: int = 30,
) -> pymysql.connections.Connection:
    log.info(f"[cqmDb] Connecting MySQL -> {host}:{port}/{database} as {user}")
    return pymysql.connect(
        host=host,
        port=port,
        user=user,
        password=password,
        database=database,
        connect_timeout=connect_timeout,
        cursorclass=pymysql.cursors.DictCursor,
        autocommit=False,
    )


def resolve_component_id(conn: pymysql.connections.Connection, component_key: str) -> int:
    """Look up the numeric ``id`` for the given key/venturedive_id/component_key.

    Accepts:
      * a stringified numeric id (returned as-is)
      * a ``venturedive_id``
      * a ``component_key``
    """
    if component_key.strip().isdigit():
        return int(component_key.strip())

    sql = (
        "SELECT id, component_key, venturedive_id FROM repo_component "
        "WHERE venturedive_id = %s OR component_key = %s LIMIT 1"
    )
    with conn.cursor() as cursor:
        cursor.execute(sql, (component_key, component_key))
        row = cursor.fetchone()
    if not row:
        raise RuntimeError(
            f'No row in repo_component with venturedive_id or component_key = "{component_key}". '
            "Use `python scripts/cqm_component_lookup.py <substring>` to find a registered key."
        )
    return int(row["id"])


def resolve_commit_id() -> str:
    """Pick COMMIT_ID from env, or fall back to ``git rev-parse HEAD``."""
    explicit = env("COMMIT_ID")
    if explicit:
        return explicit.strip()
    git = shutil.which("git")
    if not git:
        return "unknown"
    try:
        out = subprocess.run(
            [git, "rev-parse", "HEAD"],
            cwd=os.getcwd(),
            check=True,
            capture_output=True,
            text=True,
            timeout=15,
        )
        return out.stdout.strip() or "unknown"
    except Exception:  # noqa: BLE001
        return "unknown"


def insert_automation_run(
    conn: pymysql.connections.Connection,
    *,
    component_id: int,
    commit_id: str,
    total: int,
    passed: int,
    failed: int,
    skipped: int,
    started_at: dt.datetime,
    finished_at: dt.datetime,
) -> int:
    sql = (
        "INSERT INTO automation_run "
        "(component_id, master_branch_commit_id, "
        " total_test_cases, total_test_passed, total_test_failed, total_test_skipped, "
        " execution_start_time, execution_end_time, executed_at) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)"
    )
    with conn.cursor() as cursor:
        cursor.execute(
            sql,
            (
                component_id,
                commit_id,
                total,
                passed,
                failed,
                skipped,
                started_at,
                finished_at,
                finished_at,
            ),
        )
        return int(cursor.lastrowid)


def insert_test_case_executions(
    conn: pymysql.connections.Connection,
    automation_run_id: int,
    rows: Iterable[dict],
) -> int:
    """Insert N rows for ``test_case_execution``. Returns the count inserted.

    Schema (verified against ``sonar_qube_data.test_case_execution``):
      ``automation_run_id``, ``test_case_id`` (TestRail tcId or empty),
      ``test_case_name``, ``test_case_status``, ``failure_reason``,
      ``test_start_time``, ``test_end_time``, ``recorded_at`` (all timestamps NOT NULL).

    Each row dict accepts:
      ``name``, ``status``, ``duration_ms``, optional ``test_case_id``,
      optional ``error_message``, ``executed_at`` (used for end + recorded times).
    """
    payload = list(rows)
    if not payload:
        return 0
    sql = (
        "INSERT INTO test_case_execution "
        "(automation_run_id, test_case_id, test_case_name, test_case_status, "
        " failure_reason, test_start_time, test_end_time, recorded_at) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s, %s)"
    )
    values = []
    for r in payload:
        end_time: dt.datetime = r["executed_at"]
        duration_ms = int(r.get("duration_ms", 0))
        start_time: dt.datetime = end_time - dt.timedelta(milliseconds=duration_ms)
        values.append(
            (
                automation_run_id,
                (r.get("test_case_id") or ""),
                r["name"],
                r["status"],
                r.get("error_message"),
                start_time,
                end_time,
                end_time,
            )
        )
    with conn.cursor() as cursor:
        cursor.executemany(sql, values)
    return len(values)
