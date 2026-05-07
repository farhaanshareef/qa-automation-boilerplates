"""pytest plugin that publishes test outcomes to the CQM (Sonar) database.

Routing precedence (do not change without thinking):

  1. ``CQM_DIRECT_DB=1`` -> DIRECT only, skip AWS.
  2. AWS env complete -> AWS first; on failure fall back to DIRECT iff DB_*
     env populated AND ``CQM_DIRECT_DB`` is NOT ``0``.
  3. AWS env incomplete + DB_* populated -> DIRECT only.
  4. Neither path usable -> log warning, skip publish (test run still passes).

Status mapping:

  * passed  -> "PASS"
  * failed  -> "FAIL"
  * skipped -> "SKIP" (CQM is happy to receive these, unlike TestRail)
"""

from __future__ import annotations

import datetime as dt
from typing import Any

import pytest

from src.reporting.cqm import aws_cqm_publisher as aws
from src.reporting.cqm import cqm_db
from src.reporting.cqm import direct_cqm_publisher as direct
from src.reporting.env_loader import env, env_bool
from src.reporting.reporter_utils import (
    OUTCOME_FAILED,
    OUTCOME_PASSED,
    OUTCOME_SKIPPED,
    TestRecord,
    from_pytest_report,
)
from src.utilities.logger import log


class CqmPlugin:
    """Collect → publish at session end."""

    def __init__(self) -> None:
        self.records: dict[str, TestRecord] = {}
        self._phase: dict[str, str] = {}
        self._started_at: dt.datetime | None = None
        self._finished_at: dt.datetime | None = None

    # ---- pytest hooks -------------------------------------------------

    def pytest_sessionstart(self, session: pytest.Session) -> None:
        self._started_at = dt.datetime.now()

    def pytest_runtest_logreport(self, report: pytest.TestReport) -> None:
        if report.when not in {"setup", "call"}:
            return
        if self._phase.get(report.nodeid) == "call" and report.when != "call":
            return
        item = _ITEM_CACHE.get(report.nodeid)
        if item is None:
            return
        record = from_pytest_report(item, report)
        if report.when == "setup" and report.failed:
            record.outcome = OUTCOME_FAILED
        self.records[report.nodeid] = record
        self._phase[report.nodeid] = report.when

    @pytest.hookimpl(trylast=True)
    def pytest_collection_modifyitems(
        self, session: pytest.Session, config: pytest.Config, items: list[pytest.Item]
    ) -> None:
        for item in items:
            _ITEM_CACHE[item.nodeid] = item

    def pytest_sessionfinish(self, session: pytest.Session, exitstatus: int) -> None:
        self._finished_at = dt.datetime.now()
        if not env_bool("CQM_INTEGRATION", False):
            return

        log.info("================ CQM REPORT ================")
        records = list(self.records.values())
        passed = sum(1 for r in records if r.outcome == OUTCOME_PASSED)
        failed = sum(1 for r in records if r.outcome == OUTCOME_FAILED)
        skipped = sum(1 for r in records if r.outcome == OUTCOME_SKIPPED)
        log.info(
            f"[CqmReporter] Collected {len(records)} test(s) "
            f"(passed={passed}, failed={failed}, skipped={skipped})."
        )
        if not records:
            log.info("[CqmReporter] No tests to publish — exiting.")
            return

        component_key = env("COMPONENT_KEY") or env("COMPONENT_KEY_MOBILE") or env("COMPONENT_KEY_API") or env("COMPONENT_KEY_UI")
        if not component_key:
            log.warning("[CqmReporter] COMPONENT_KEY is not set — cannot resolve component_id. Skipping publish.")
            return

        try:
            self._publish(component_key, records, passed, failed, skipped)
        except Exception as err:  # noqa: BLE001
            log.warning(f"[CqmReporter] Publish failed: {err}")

    # ---- routing ------------------------------------------------------

    def _publish(
        self,
        component_key: str,
        records: list[TestRecord],
        passed: int,
        failed: int,
        skipped: int,
    ) -> None:
        if direct.is_forced():
            log.info("[CqmReporter] CQM_DIRECT_DB=1 -> using DIRECT path only.")
            with direct.open_session() as (conn, _port):
                self._do_publish(conn, component_key, records, passed, failed, skipped, mode="direct")
            return

        if aws.is_configured():
            log.info("[CqmReporter] Routing — AWS configured (preferred); direct DB available as fallback.")
            log.info("[CqmReporter] Mode: AWS (Secrets Manager + SSH tunnel + MySQL).")
            try:
                with aws.open_session() as (conn, _port):
                    self._do_publish(conn, component_key, records, passed, failed, skipped, mode="aws")
                return
            except Exception as err:  # noqa: BLE001
                log.warning(f"[CqmReporter] AWS path failed: {err}")
                if not direct.is_available() or direct.is_disabled_explicitly():
                    raise
                log.info("[CqmReporter] Falling back to DIRECT (DB_* env detected; AWS unavailable).")

        # Either no AWS configured, or AWS attempted-and-failed.
        log.info("[CqmReporter] Mode: DIRECT (SSH tunnel + MySQL, no AWS Secrets Manager).")
        with direct.open_session() as (conn, _port):
            self._do_publish(conn, component_key, records, passed, failed, skipped, mode="direct")

    def _do_publish(
        self,
        conn: Any,
        component_key: str,
        records: list[TestRecord],
        passed: int,
        failed: int,
        skipped: int,
        *,
        mode: str,
    ) -> None:
        component_id = cqm_db.resolve_component_id(conn, component_key)
        commit_id = cqm_db.resolve_commit_id()
        started = self._started_at or dt.datetime.now()
        finished = self._finished_at or dt.datetime.now()

        run_id = cqm_db.insert_automation_run(
            conn,
            component_id=component_id,
            commit_id=commit_id,
            total=len(records),
            passed=passed,
            failed=failed,
            skipped=skipped,
            started_at=started,
            finished_at=finished,
        )
        rows = [_record_to_row(r, finished) for r in records]
        inserted = cqm_db.insert_test_case_executions(conn, run_id, rows)
        conn.commit()
        log.info(
            f"[CqmReporter] SUCCESS — Inserted automation_run={run_id}, tests={inserted} ({mode} mode)."
        )


_ITEM_CACHE: dict[str, pytest.Item] = {}


def _record_to_row(rec: TestRecord, executed_at: dt.datetime) -> dict[str, Any]:
    if rec.outcome == OUTCOME_PASSED:
        status = cqm_db.STATUS_PASS
    elif rec.outcome == OUTCOME_FAILED:
        status = cqm_db.STATUS_FAIL
    else:
        status = cqm_db.STATUS_SKIP
    case_id = rec.automation_ids[0] if rec.automation_ids else ""
    return {
        "name": rec.title,
        "status": status,
        "duration_ms": int(rec.duration_s * 1000),
        "error_message": rec.error_message,
        "executed_at": executed_at,
        "test_case_id": case_id,
    }


__all__ = ["CqmPlugin"]
