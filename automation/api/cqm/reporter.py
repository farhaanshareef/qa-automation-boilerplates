"""CQM publish orchestrator (Python port of api-js/reporters/cqmReporter.cjs).

Routing precedence (mirrors the JS reference):

1. ``CQM_DIRECT_DB=1``   → force DIRECT, skip AWS entirely.
2. ``CQM_DIRECT_DB=0``   → AWS only, NO direct fallback even if AWS fails.
3. unset (default)       → try AWS first; if AWS env is incomplete or AWS
                            throws at runtime AND ``DB_HOST/USER/PASSWORD/NAME``
                            are populated, fall back to DIRECT.

Public entry point:

* ``publish_records_to_cqm(records, *, started_at)`` — given a list of
  orchestrator-shape pytest records and the wall-clock start time, format /
  insert one ``automation_run`` row + N ``test_case_execution`` rows.
"""
from __future__ import annotations

import logging
import pathlib
import sys
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Iterable


def _utc_now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)

from . import aws as aws_path
from . import direct as direct_path
from .utils import (
    aws_path_configured,
    cqm_enabled,
    format_datetime,
    resolve_commit_id,
    resolve_component_key,
    summarize_counts,
    to_cqm_record,
)

logger = logging.getLogger(__name__)

_LAYER_ROOT = pathlib.Path(__file__).resolve().parent.parent
_REPORTS_DIR = _LAYER_ROOT.parent / "reports"
_STATUS_LOG_PATH = _REPORTS_DIR / "cqm-last-run.log"
_BANNER = "================ CQM REPORT ================"


@dataclass
class CqmRouteDecision:
    primary: str | None  # 'aws' | 'direct' | None
    fallback: str | None  # 'direct' | None
    reason: str


@dataclass
class CqmOutcome:
    success: bool
    automation_run_id: int | None = None
    inserted_tests: int = 0
    mode: str | None = None  # 'aws' | 'direct'
    skipped_reason: str | None = None
    error: str | None = None


def decide_cqm_path() -> CqmRouteDecision:
    direct_available = direct_path.direct_db_available()
    direct_forced = direct_path.direct_db_forced()
    direct_forbidden = direct_path.direct_db_disabled_explicitly()
    aws_ready = aws_path_configured()

    if direct_forced:
        return CqmRouteDecision(
            primary="direct",
            fallback=None,
            reason="CQM_DIRECT_DB=1 forces direct DB; AWS path skipped.",
        )
    if aws_ready:
        if direct_available and not direct_forbidden:
            reason = "AWS configured (preferred); direct DB available as fallback."
            return CqmRouteDecision(primary="aws", fallback="direct", reason=reason)
        if direct_forbidden:
            reason = (
                "AWS configured (preferred); direct fallback disabled by CQM_DIRECT_DB=0."
            )
        else:
            reason = "AWS configured (preferred); no direct fallback available (DB_* not set)."
        return CqmRouteDecision(primary="aws", fallback=None, reason=reason)
    if direct_available and not direct_forbidden:
        return CqmRouteDecision(
            primary="direct",
            fallback=None,
            reason="AWS env incomplete; falling through to direct DB.",
        )
    return CqmRouteDecision(
        primary=None,
        fallback=None,
        reason=(
            "Neither path is usable: AWS env incomplete and "
            + (
                "direct DB explicitly disabled (CQM_DIRECT_DB=0)."
                if direct_forbidden
                else "direct DB env (DB_HOST/USER/PASSWORD/NAME) not populated."
            )
        ),
    )


def _write_status(lines: list[str]) -> None:
    try:
        _REPORTS_DIR.mkdir(parents=True, exist_ok=True)
        header = f"# CQM last run — {_utc_now().isoformat()}Z\n"
        _STATUS_LOG_PATH.write_text(header + "\n".join(lines) + "\n", encoding="utf-8")
    except OSError:
        logger.debug("CQM status log write failed", exc_info=True)


def _log_both(buffer: list[str], line: str) -> None:
    """Push to stderr (so it shows below the test summary) AND record."""
    sys.stderr.write(line + "\n")
    sys.stderr.flush()
    buffer.append(line)


def _build_cqm_rows(records: Iterable[dict]) -> list[dict]:
    rows: list[dict] = []
    for record in records:
        started_at = record.get("started_at") or _utc_now()
        ended_at = record.get("ended_at") or started_at
        recorded_at = record.get("recorded_at") or _utc_now()
        rows.append(
            to_cqm_record(
                record,
                started_at=started_at,
                ended_at=ended_at,
                recorded_at=recorded_at,
            )
        )
    return rows


def publish_records_to_cqm(
    records: Iterable[dict],
    *,
    started_at: datetime,
) -> CqmOutcome:
    """Format records and INSERT them into the CQM DB."""
    status_lines: list[str] = []
    sys.stderr.write("\n" + _BANNER + "\n")

    if not cqm_enabled():
        _log_both(
            status_lines,
            "[CqmReporter] DISABLED — CQM_INTEGRATION is not 1/true/yes; skipping CQM publish.",
        )
        sys.stderr.write(_BANNER + "\n\n")
        _write_status(status_lines)
        return CqmOutcome(success=False, skipped_reason="CQM_INTEGRATION not enabled")

    _log_both(status_lines, "[CqmReporter] Starting CQM publish flow…")

    cqm_rows = _build_cqm_rows(records)
    passed, failed, skipped = summarize_counts(cqm_rows)
    total_cases = passed + failed + skipped
    _log_both(
        status_lines,
        f"[CqmReporter] Collected {len(cqm_rows)} test(s) "
        f"(passed={passed}, failed={failed}, skipped={skipped}).",
    )

    if total_cases == 0:
        _log_both(
            status_lines,
            "[CqmReporter] No executed test rows to publish — skipping CQM "
            "(would otherwise insert an empty automation_run row).",
        )
        sys.stderr.write(_BANNER + "\n\n")
        _write_status(status_lines)
        return CqmOutcome(
            success=False, skipped_reason="no test rows collected from this run"
        )

    decision = decide_cqm_path()
    _log_both(status_lines, f"[CqmReporter] Routing — {decision.reason}")

    if decision.primary is None:
        _log_both(
            status_lines,
            "[CqmReporter] FAILED — no usable CQM path "
            "(set AWS_* + SSH_* for AWS path, or DB_* for direct path).",
        )
        sys.stderr.write(_BANNER + "\n\n")
        _write_status(status_lines)
        return CqmOutcome(success=False, skipped_reason=decision.reason)

    execution_start = format_datetime(started_at)
    execution_end = format_datetime(_utc_now())
    component_key = resolve_component_key()
    commit_id = resolve_commit_id()

    last_error: Exception | None = None

    if decision.primary == "aws":
        try:
            outcome = _run_path(
                mode="aws",
                cqm_rows=cqm_rows,
                component_key=component_key,
                commit_id=commit_id,
                execution_start=execution_start,
                execution_end=execution_end,
                passed=passed,
                failed=failed,
                skipped=skipped,
                total_cases=total_cases,
                status_lines=status_lines,
            )
            sys.stderr.write(_BANNER + "\n\n")
            _write_status(status_lines)
            return outcome
        except Exception as exc:  # AWS path failed — try fallback if allowed.
            last_error = exc
            _log_both(status_lines, f"[CqmReporter] AWS path failed: {exc}")
            if decision.fallback != "direct":
                sys.stderr.write(_BANNER + "\n\n")
                _write_status(status_lines)
                return CqmOutcome(success=False, error=str(exc), mode="aws")
            _log_both(
                status_lines,
                "[CqmReporter] Falling back to DIRECT (DB_* env detected; AWS unavailable).",
            )

    try:
        outcome = _run_path(
            mode="direct",
            cqm_rows=cqm_rows,
            component_key=component_key,
            commit_id=commit_id,
            execution_start=execution_start,
            execution_end=execution_end,
            passed=passed,
            failed=failed,
            skipped=skipped,
            total_cases=total_cases,
            status_lines=status_lines,
        )
        sys.stderr.write(_BANNER + "\n\n")
        _write_status(status_lines)
        return outcome
    except Exception as exc:
        last_error = exc
        _log_both(status_lines, f"[CqmReporter] Direct path failed: {exc}")

    sys.stderr.write(_BANNER + "\n\n")
    _write_status(status_lines)
    return CqmOutcome(success=False, error=str(last_error), mode="direct")


def _run_path(
    *,
    mode: str,
    cqm_rows: list[dict],
    component_key: str,
    commit_id: str,
    execution_start: str,
    execution_end: str,
    passed: int,
    failed: int,
    skipped: int,
    total_cases: int,
    status_lines: list[str],
) -> CqmOutcome:
    if mode == "aws":
        cm = aws_path.open_aws_connection(_LAYER_ROOT)
        _log_both(status_lines, "[CqmReporter] Mode: AWS (Secrets Manager + sshtunnel + PyMySQL).")
    else:
        cfg = direct_path.resolve_direct_db_config(_LAYER_ROOT)
        cm = direct_path.open_direct_connection(cfg)
        _log_both(
            status_lines,
            f"[CqmReporter] Mode: DIRECT (SSH tunnel + MySQL). ssh={cfg.ssh_user}@{cfg.ssh_host}:{cfg.ssh_port}, "
            f"db={cfg.db_host}:{cfg.db_port}/{cfg.db_name}, user={cfg.db_user}.",
        )

    with cm as conn:
        _log_both(
            status_lines,
            f"[CqmReporter] {mode.upper()} DB connection established.",
        )
        component_id = direct_path.lookup_component_id_by_key(conn, component_key)
        _log_both(
            status_lines,
            f"[CqmReporter] Inserting automation_run for component={component_key} "
            f"(id={component_id}), commit={commit_id}.",
        )
        run_id = direct_path.insert_automation_run(
            conn,
            {
                "component_id": component_id,
                "master_branch_commit_id": commit_id,
                "total_test_cases": total_cases,
                "total_test_passed": passed,
                "total_test_failed": failed,
                "total_test_skipped": skipped,
                "execution_start_time": execution_start,
                "execution_end_time": execution_end,
                "executed_at": execution_end,
            },
        )
        inserted = direct_path.insert_test_executions(conn, run_id, cqm_rows)
        _log_both(
            status_lines,
            f"[CqmReporter] SUCCESS — Inserted automation_run={run_id}, "
            f"tests={inserted} ({mode} mode).",
        )
        return CqmOutcome(
            success=True,
            automation_run_id=run_id,
            inserted_tests=inserted,
            mode=mode,
        )
