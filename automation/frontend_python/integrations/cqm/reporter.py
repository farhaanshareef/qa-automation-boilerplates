"""Session-level CQM aggregation — mirrors reporters/cqmReporter.js onTestEnd/onEnd."""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any

from .backends import _git_commit_short, load_backend
from .formatting import (
    clean_failure_reason,
    cqm_enabled,
    format_datetime_cqm,
    format_scenario_title,
    resolve_commit_id,
    resolve_component_key,
)

logger = logging.getLogger(__name__)


class CqmSessionReporter:
    def __init__(self) -> None:
        self._start = datetime.now(timezone.utc)
        self._rows: list[dict[str, Any]] = []
        self._passed = 0
        self._failed = 0
        self._skipped = 0

    def pytest_sessionstart(self) -> None:
        self._start = datetime.now(timezone.utc)
        self._rows = []
        self._passed = 0
        self._failed = 0
        self._skipped = 0

    def pytest_runtest_logreport(self, report: Any) -> None:
        if report.when != "call":
            return
        outcome = report.outcome
        duration_s = float(getattr(report, "duration", 0.0) or 0.0)
        end = datetime.now(timezone.utc)
        start = end - timedelta(seconds=duration_s)
        longrepr = str(getattr(report, "longreprtext", "") or "")

        is_passed = outcome == "passed"
        is_skipped = outcome == "skipped"
        is_failed = outcome in ("failed", "error")

        failure_reason = None
        if is_failed:
            failure_reason = clean_failure_reason(longrepr or "Unknown error")

        status_label = "Passed" if is_passed else "Skipped" if is_skipped else "Failed"
        nodeid = getattr(report, "nodeid", "")

        self._rows.append(
            {
                "test_case_name": format_scenario_title(nodeid),
                "test_case_status": status_label,
                "failure_reason": failure_reason,
                "test_start_time": format_datetime_cqm(start),
                "test_end_time": format_datetime_cqm(end),
                "recorded_at": format_datetime_cqm(datetime.now(timezone.utc)),
            }
        )

        if is_passed:
            self._passed += 1
        elif is_skipped:
            self._skipped += 1
        else:
            self._failed += 1

    def pytest_sessionfinish(self, session: Any, exitstatus: int) -> None:  # noqa: ARG002
        if not cqm_enabled():
            return

        backend = load_backend()
        if backend is None:
            logger.error(
                "[CQM] CQM_INTEGRATION enabled but no backend. "
                "Set CQM_USE_STUB=1 for dry-run logging or CQM_BACKEND_MODULE=mypkg.module:Class.",
            )
            return

        db: Any = None
        try:
            db = backend.connect()
            component_key = resolve_component_key()
            component_id = backend.get_component_id_by_key(db, component_key)
            commit_id = resolve_commit_id(_git_commit_short)
            execution_start = format_datetime_cqm(self._start)
            execution_end = format_datetime_cqm(datetime.now(timezone.utc))
            recorded_at = execution_end
            total = self._passed + self._failed + self._skipped

            run_id = backend.insert_automation_run(
                db,
                component_id=component_id,
                commit_id=commit_id,
                total_cases=total,
                passed=self._passed,
                failed=self._failed,
                skipped=self._skipped,
                execution_start=execution_start,
                execution_end=execution_end,
                recorded_at=recorded_at,
            )
            backend.insert_test_execution_records(db, self._rows, run_id)
            logger.info("[CQM] Inserted automation_run=%s, tests=%s", run_id, len(self._rows))
        except (ImportError, OSError, RuntimeError, ValueError, TypeError, AttributeError) as exc:
            logger.error("[CQM] Failed to report to CQM DB: %s", exc)
        finally:
            if db is not None:
                backend.close(db)
