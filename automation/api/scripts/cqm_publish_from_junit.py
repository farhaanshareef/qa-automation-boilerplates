"""CQM JUnit-based publish — symmetric to ``testrail_publish_from_junit.py``.

Use when the live conftest hook didn't run (e.g. CI split between
``pytest`` and a separate publish job, or the CQM dependencies were
unavailable when the test session executed).
"""
from __future__ import annotations

import logging
import sys
from datetime import datetime, timezone

from . import _bootstrap  # noqa: F401  (loads .env + sys.path)
from cqm.reporter import publish_records_to_cqm
from cqm.utils import cqm_enabled
from scripts.testrail_publish_from_junit import (
    _read_records_with_retry,
    _resolve_junit_path,
)
from utils.publish_mode import (
    filter_executed,
    is_report_mode,
    summarize_dropped,
)

logger = logging.getLogger("cqm.publish_from_junit")


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    if not cqm_enabled():
        logger.info("[CQM] CQM_INTEGRATION not enabled — nothing to publish.")
        return 0

    junit_path = _resolve_junit_path()
    if not junit_path.exists():
        logger.warning("[CQM] JUnit file missing at %s; cannot publish.", junit_path)
        return 0

    records = _read_records_with_retry(junit_path)
    if not records:
        logger.warning(
            "[CQM] JUnit at %s had no parsable <testcase> rows after waiting — "
            "publish skipped.",
            junit_path,
        )
        return 0

    if is_report_mode():
        records, dropped = filter_executed(records)
        logger.info(
            "[CQM] PUBLISH_MODE=report — keeping %d executed row(s); "
            "dropping %s.",
            len(records),
            summarize_dropped(dropped),
        )
        if not records:
            logger.warning(
                "[CQM] PUBLISH_MODE=report and zero passed/failed rows in "
                "%s — nothing to publish.",
                junit_path,
            )
            return 0

    outcome = publish_records_to_cqm(
        records,
        started_at=datetime.now(timezone.utc).replace(tzinfo=None),
    )
    if outcome.success:
        logger.info(
            "[CQM] Published automation_run=%s, tests=%d (%s mode).",
            outcome.automation_run_id,
            outcome.inserted_tests,
            outcome.mode,
        )
        return 0

    logger.warning(
        "[CQM] Publish did not succeed: %s",
        outcome.error or outcome.skipped_reason or "unknown",
    )
    return 1


if __name__ == "__main__":
    sys.exit(main())
