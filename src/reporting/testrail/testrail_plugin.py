"""pytest plugin that publishes Mocha-style results to TestRail.

Hooks used:

  * ``pytest_runtest_logreport`` — called once per phase (setup/call/teardown).
    We capture the call-phase result (or setup-phase failure) for each test.
  * ``pytest_sessionfinish`` — final hook; we batch-post collected results to
    the run id pinned in ``testrail/run_context.json``.

Status mapping:

  * passed  -> 1
  * failed  -> 5
  * skipped -> NOT POSTED (TestRail rejects ``status_id=3`` "Untested")
"""

from __future__ import annotations

import os
from typing import Any

import pytest

from src.reporting.reporter_utils import (
    OUTCOME_FAILED,
    OUTCOME_PASSED,
    OUTCOME_SKIPPED,
    TestRecord,
    filter_with_ids,
    from_pytest_report,
)
from src.reporting.testrail import testrail_config as config
from src.reporting.testrail.mapping_store import MappingStore
from src.reporting.testrail.testrail_client import TestRailClient
from src.utilities.logger import log

STATUS_PASSED = 1
STATUS_FAILED = 5


class TestRailPlugin:
    """pytest plugin: collect → publish at session end."""

    def __init__(self) -> None:
        self.records: dict[str, TestRecord] = {}
        # Track which phase produced each record so call-phase results win
        # over earlier setup-phase failures for the same nodeid.
        self._phase: dict[str, str] = {}

    # ---- pytest hooks -------------------------------------------------

    def pytest_runtest_logreport(self, report: pytest.TestReport) -> None:
        if report.when not in {"setup", "call"}:
            return
        # Only override an earlier 'setup' record with a 'call' record.
        existing_phase = self._phase.get(report.nodeid)
        if existing_phase == "call" and report.when != "call":
            return

        item = self._find_item(report)
        if item is None:
            return
        record = from_pytest_report(item, report)
        # If setup failed, force the outcome to failed even if pytest reports it
        # under a different phase.
        if report.when == "setup" and report.failed:
            record.outcome = OUTCOME_FAILED
        self.records[report.nodeid] = record
        self._phase[report.nodeid] = report.when

    def pytest_sessionfinish(self, session: pytest.Session, exitstatus: int) -> None:
        cfg = config.load()
        if not cfg.enabled:
            return

        records = list(self.records.values())
        if not records:
            log.info("[TestRail] No test results collected from this run — nothing to publish.")
            return

        if not config.has_required(cfg):
            log.warning(
                "[TestRail] Integration is ON but TESTRAIL_URL / USERNAME / PASSWORD / "
                "PROJECT_ID env vars are incomplete — skipping publish."
            )
            return

        store = MappingStore(config.DEFAULT_MAPPING_FILE, config.DEFAULT_RUN_CONTEXT_FILE)
        ctx = store.load_run_context() or {}
        run_id = ctx.get("runId")
        if not run_id:
            log.warning(
                f"[TestRail] No runId in {config.DEFAULT_RUN_CONTEXT_FILE}. "
                "Run `python scripts/testrail_create_run.py` first."
            )
            return

        mapping = store.load_mapping()
        if not mapping:
            log.warning(
                f"[TestRail] {config.DEFAULT_MAPPING_FILE} is empty. "
                "Run `python scripts/testrail_import.py` first."
            )
            return

        # Build the add_results_for_cases payload.
        results, skipped_count = self._build_results(records, mapping, cfg)
        if skipped_count:
            log.info(f"[TestRail] Filtered {skipped_count} skipped record(s) — TestRail rejects status_id=3.")

        if not results:
            log.info("[TestRail] No publishable results after filtering — nothing to send.")
            return

        client = TestRailClient(cfg.url, cfg.username, cfg.password)
        try:
            client.add_results_for_cases(int(run_id), {"results": results})
            log.info(f"[TestRail] Posted {len(results)} result(s) to run {run_id}.")
        except Exception as err:  # noqa: BLE001
            log.warning(f"[TestRail] Publish failed: {err}")

    # ---- internals ----------------------------------------------------

    def _find_item(self, report: pytest.TestReport) -> pytest.Item | None:
        # The session is on the running config; pull items from the same nodeid.
        # ``report.user_properties`` does NOT carry the item, so we look it up
        # via the active session's items collection.
        try:
            from _pytest.config import get_plugin_manager  # type: ignore

            del get_plugin_manager  # silences unused import on some envs
        except Exception:  # noqa: BLE001
            pass
        # Walk the active session items via a class-level cache (set by
        # `pytest_collection_modifyitems` below).
        return _ITEM_CACHE.get(report.nodeid)

    @pytest.hookimpl(trylast=True)
    def pytest_collection_modifyitems(
        self, session: pytest.Session, config: pytest.Config, items: list[pytest.Item]
    ) -> None:
        for item in items:
            _ITEM_CACHE[item.nodeid] = item

    def _build_results(
        self,
        records: list[TestRecord],
        mapping: dict[str, int],
        cfg: config.TestRailConfig,
    ) -> tuple[list[dict[str, Any]], int]:
        results: list[dict[str, Any]] = []
        skipped_count = 0
        for rec in records:
            if rec.outcome == OUTCOME_SKIPPED:
                skipped_count += 1
                continue
            for tc_id in rec.automation_ids:
                case_id = mapping.get(tc_id)
                if case_id is None:
                    log.warning(
                        f"[TestRail] {tc_id} not found in case_mapping.json — "
                        "did you forget `python scripts/testrail_import.py`?"
                    )
                    continue
                payload: dict[str, Any] = {
                    "case_id": int(case_id),
                    "status_id": STATUS_PASSED if rec.passed else STATUS_FAILED,
                    "comment": _build_comment(rec),
                    "elapsed": _to_elapsed(rec.duration_s),
                }
                if cfg.custom_executionername:
                    try:
                        payload["custom_executionername"] = int(cfg.custom_executionername)
                    except ValueError:
                        payload["custom_executionername"] = cfg.custom_executionername
                results.append(payload)
        return results, skipped_count


_ITEM_CACHE: dict[str, pytest.Item] = {}


def _build_comment(rec: TestRecord) -> str:
    parts = [f"{rec.title}", f"node: {rec.nodeid}"]
    if rec.failed and rec.error_message:
        parts.append("--- failure ---")
        parts.append(rec.error_message)
    return "\n".join(parts)


def _to_elapsed(duration_s: float) -> str:
    seconds = max(1, round(duration_s))
    return f"{seconds}s"


__all__ = ["TestRailPlugin"]
