"""Direct CQM database publish path — SSH tunnel + PyMySQL.

Python port of api-js/reporters/cqmDirect.cjs. Activated when
``CQM_DIRECT_DB=1`` OR all of ``DB_HOST/DB_USER/DB_PASSWORD/DB_NAME`` are set.

Steps:

1. Open an SSH tunnel to the bastion using the same key the AWS path uses.
2. Connect MySQL to the local end of the forwarded port via PyMySQL.
3. INSERT one ``automation_run`` row + N ``test_case_execution`` rows.
"""
from __future__ import annotations

import logging
import os
import pathlib
import re
from contextlib import contextmanager
from dataclasses import dataclass
from typing import Iterable, Iterator

import pymysql
from sshtunnel import SSHTunnelForwarder

from .utils import (
    DEFAULT_DB_PORT,
    DEFAULT_SSH_PORT,
    env_first,
    parse_positive_int,
    resolve_secret_path,
)

logger = logging.getLogger(__name__)

_DIGITS_RE = re.compile(r"^\d+$")
_SSH_TUNNEL_TIMEOUT_S = 20.0
_INSERT_RUN_SQL = """
INSERT INTO automation_run (
    component_id,
    master_branch_commit_id,
    total_test_cases,
    total_test_passed,
    total_test_failed,
    total_test_skipped,
    execution_start_time,
    execution_end_time,
    executed_at
) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
"""
_INSERT_TEST_SQL = """
INSERT INTO test_case_execution (
    automation_run_id,
    test_case_id,
    test_case_name,
    test_case_status,
    failure_reason,
    test_start_time,
    test_end_time,
    recorded_at
) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
"""


def _explicit_flag() -> str:
    return os.environ.get("CQM_DIRECT_DB", "").strip().lower()


def direct_db_forced() -> bool:
    return _explicit_flag() in {"1", "true", "yes"}


def direct_db_disabled_explicitly() -> bool:
    return _explicit_flag() in {"0", "false", "no"}


def direct_db_available() -> bool:
    return bool(
        env_first("DB_HOST", "MYSQL_HOST")
        and env_first("DB_USER", "MYSQL_USER")
        and env_first("DB_PASSWORD", "MYSQL_PASSWORD", "DB_PASS")
        and env_first("DB_NAME", "MYSQL_DATABASE")
    )


@dataclass
class DirectDbConfig:
    ssh_host: str
    ssh_port: int
    ssh_user: str
    ssh_key_path: str
    db_host: str
    db_port: int
    db_user: str
    db_password: str
    db_name: str


def resolve_direct_db_config(layer_root: pathlib.Path) -> DirectDbConfig:
    ssh_key_raw = env_first("SSH_KEY_PATH", "SSH_PEM_PATH", "SONAR_SSH_PEM_PATH")
    ssh_key_path = resolve_secret_path(ssh_key_raw, layer_root) if ssh_key_raw else ssh_key_raw
    return DirectDbConfig(
        ssh_host=env_first("SSH_HOST", "SONAR_SSH_HOST"),
        ssh_port=parse_positive_int(
            env_first("SSH_PORT", "SONAR_SSH_PORT"), DEFAULT_SSH_PORT
        ),
        ssh_user=env_first("SSH_USER", "SONAR_SSH_USER"),
        ssh_key_path=ssh_key_path,
        db_host=env_first("DB_HOST", "MYSQL_HOST"),
        db_port=parse_positive_int(env_first("DB_PORT", "MYSQL_PORT"), DEFAULT_DB_PORT),
        db_user=env_first("DB_USER", "MYSQL_USER"),
        db_password=env_first("DB_PASSWORD", "MYSQL_PASSWORD", "DB_PASS"),
        db_name=env_first("DB_NAME", "MYSQL_DATABASE"),
    )


def validate_direct_db_config(cfg: DirectDbConfig) -> None:
    required = (
        ("ssh_host", "SSH_HOST"),
        ("ssh_user", "SSH_USER"),
        ("ssh_key_path", "SSH_KEY_PATH"),
        ("db_host", "DB_HOST"),
        ("db_user", "DB_USER"),
        ("db_name", "DB_NAME"),
    )
    missing = [env_name for attr, env_name in required if not getattr(cfg, attr)]
    if missing:
        raise RuntimeError(f"CQM direct-DB mode missing env: {', '.join(missing)}")
    if not pathlib.Path(cfg.ssh_key_path).exists():
        raise RuntimeError(
            f"CQM direct-DB: SSH key not found at {cfg.ssh_key_path}"
        )


@contextmanager
def open_direct_connection(cfg: DirectDbConfig) -> Iterator[pymysql.connections.Connection]:
    """Open SSH tunnel + MySQL connection; close both on exit."""
    validate_direct_db_config(cfg)
    tunnel = SSHTunnelForwarder(
        (cfg.ssh_host, cfg.ssh_port),
        ssh_username=cfg.ssh_user,
        ssh_pkey=cfg.ssh_key_path,
        remote_bind_address=(cfg.db_host, cfg.db_port),
    )
    tunnel.daemon_forward_servers = True
    tunnel.start()
    conn: pymysql.connections.Connection | None = None
    try:
        conn = pymysql.connect(
            host="127.0.0.1",
            port=tunnel.local_bind_port,
            user=cfg.db_user,
            password=cfg.db_password,
            database=cfg.db_name,
            charset="utf8mb4",
            cursorclass=pymysql.cursors.DictCursor,
            connect_timeout=int(_SSH_TUNNEL_TIMEOUT_S),
        )
        yield conn
    finally:
        try:
            if conn is not None:
                conn.close()
        except Exception:
            logger.debug("CQM direct: MySQL close raised", exc_info=True)
        try:
            tunnel.stop()
        except Exception:
            logger.debug("CQM direct: SSH tunnel stop raised", exc_info=True)


def lookup_component_id_by_key(
    conn: pymysql.connections.Connection, component_key: str
) -> int:
    if not component_key:
        raise RuntimeError("lookup_component_id_by_key: componentKey is empty")
    if _DIGITS_RE.fullmatch(component_key):
        return int(component_key)
    with conn.cursor() as cur:
        cur.execute(
            "SELECT id FROM repo_component "
            "WHERE venturedive_id = %s OR component_key = %s LIMIT 1",
            (component_key, component_key),
        )
        row = cur.fetchone()
    if not row:
        raise RuntimeError(
            f'No row in repo_component with venturedive_id or component_key = "{component_key}". '
            "Either correct COMPONENT_KEY in .env or set COMPONENT_ID=<numeric id> directly."
        )
    return int(row["id"])


def insert_automation_run(
    conn: pymysql.connections.Connection, run_data: dict
) -> int:
    with conn.cursor() as cur:
        cur.execute(
            _INSERT_RUN_SQL,
            (
                run_data["component_id"],
                run_data["master_branch_commit_id"],
                run_data["total_test_cases"],
                run_data["total_test_passed"],
                run_data["total_test_failed"],
                run_data["total_test_skipped"],
                run_data["execution_start_time"],
                run_data["execution_end_time"],
                run_data["executed_at"],
            ),
        )
        run_id = cur.lastrowid
    conn.commit()
    return run_id


def insert_test_executions(
    conn: pymysql.connections.Connection,
    automation_run_id: int,
    tests: Iterable[dict],
) -> int:
    inserted = 0
    with conn.cursor() as cur:
        for test in tests:
            status = test.get("test_case_status") or "unknown"
            failure_reason = test.get("failure_reason") if status == "Failed" else None
            test_case_id = (
                test.get("test_case_id") or test.get("test_case_name") or "unknown"
            )
            cur.execute(
                _INSERT_TEST_SQL,
                (
                    automation_run_id,
                    test_case_id,
                    test.get("test_case_name") or "",
                    status,
                    failure_reason,
                    test.get("test_start_time"),
                    test.get("test_end_time"),
                    test.get("recorded_at"),
                ),
            )
            inserted += 1
    conn.commit()
    return inserted
