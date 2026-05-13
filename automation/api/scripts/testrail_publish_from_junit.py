"""Parse a pytest JUnit XML report and publish each result to TestRail.

Python equivalent of ``automation/api-js/scripts/testrail-publish-from-junit.cjs``.
Used as a fallback (or in CI splits) where the live ``conftest.py`` hook did
not run — for example when only a JUnit artifact is available.
"""
from __future__ import annotations

import logging
import os
import pathlib
import re
import sys
import time
from datetime import datetime, timezone


def _utc_now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)
from typing import Iterable
from xml.etree import ElementTree

from . import _bootstrap  # noqa: F401  (loads .env + sys.path)
from testrail.config import api_layer_root
from testrail.publish import publish_records_to_testrail, should_publish_from_env
from utils.publish_mode import (
    filter_executed,
    is_report_mode,
    summarize_dropped,
)

logger = logging.getLogger("testrail.publish_from_junit")

_DEFAULT_JUNIT = api_layer_root().parent / "reports" / "pytest-api-junit.xml"
_RATE_LIMIT_RE = re.compile(
    r"rate_limit_exceeded|rate limit|free-tier limit|quota|429.*rate", re.IGNORECASE
)
# pytest emits JUnit test names like ``test_tc_reqres_001_list_users_page_2``.
# The TestRail publisher's regex requires UPPERCASE (``TC-REQRES-001``), so
# we lift any embedded ``tc_<word>_<digits>`` token into a TestRail-style id
# and prepend it to the title before publishing.
_PYTEST_TC_ID_RE = re.compile(r"(?:^|_)tc_([a-z0-9]+)_(\d+)(?:_|$)", re.IGNORECASE)


def _normalize_title_for_publisher(name: str) -> str:
    """Return ``name`` augmented with a ``TC-MOD-NNN`` prefix when present.

    pytest snake-cased function names like ``test_tc_reqres_001_…`` already
    encode the TC-ID; surface it in the title so ``AUTOMATION_ID_PATTERN``
    in ``testrail.publish`` matches without forcing every consumer to also
    reach into pytest docstrings.
    """
    if not name:
        return name
    match = _PYTEST_TC_ID_RE.search(name)
    if not match:
        return name
    upper_id = f"TC-{match.group(1).upper()}-{match.group(2)}"
    if upper_id in name:
        return name
    return f"{upper_id} {name}"


def _resolve_junit_path() -> pathlib.Path:
    raw = os.environ.get("TESTRAIL_JUNIT_OUT", "").strip()
    if raw:
        return pathlib.Path(raw).resolve()
    return _DEFAULT_JUNIT


def _junit_fresh_enough(path: pathlib.Path) -> bool:
    raw = os.environ.get("TESTRAIL_JUNIT_MIN_MTIME_MS", "").strip()
    if not raw:
        return True
    try:
        min_ms = float(raw)
    except ValueError:
        return True
    try:
        mtime_ms = path.stat().st_mtime * 1000.0
    except OSError:
        return False
    return mtime_ms >= (min_ms - 3000)  # 3s clock skew tolerance


def _classify(testcase_el: ElementTree.Element) -> tuple[str, str]:
    if testcase_el.find("skipped") is not None:
        return "skipped", ""
    failure = testcase_el.find("failure")
    error = testcase_el.find("error")
    if failure is not None or error is not None:
        node = failure if failure is not None else error
        message = node.attrib.get("message", "") or (node.text or "")[:4000]
        if _RATE_LIMIT_RE.search(message):
            return "rate_limited", message
        return "failed", message
    return "passed", ""


def parse_records_from_junit(xml_text: str) -> list[dict]:
    records: list[dict] = []
    root = ElementTree.fromstring(xml_text)
    # JUnit may have a single <testsuite> root or a wrapping <testsuites>.
    suites = (
        list(root.iter("testsuite")) if root.tag != "testsuite" else [root]
    )
    for suite in suites:
        for testcase in suite.findall("testcase"):
            raw_name = testcase.attrib.get("name", "")
            full_title = _normalize_title_for_publisher(raw_name)
            classname = testcase.attrib.get("classname", "")
            duration_s = float(testcase.attrib.get("time", "0") or "0")
            status, error_message = _classify(testcase)
            records.append(
                {
                    "title": full_title,
                    "full_title": full_title,
                    "status": status,
                    "duration_ms": duration_s * 1000.0,
                    "error_message": error_message,
                    "file_path": classname,
                    "started_at": _utc_now(),
                    "ended_at": _utc_now(),
                    "recorded_at": _utc_now(),
                }
            )
    return records


def _read_records_with_retry(junit_path: pathlib.Path) -> list[dict]:
    for attempt in range(60):
        if junit_path.exists() and _junit_fresh_enough(junit_path):
            xml_text = junit_path.read_text(encoding="utf-8")
            try:
                records = parse_records_from_junit(xml_text)
            except ElementTree.ParseError:
                records = []
            if records:
                return records
        if attempt < 59:
            time.sleep(0.1)
    return []


def main(argv: Iterable[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    args = list(argv if argv is not None else sys.argv[1:])
    force_from_execute = "--from-execute" in args

    if not force_from_execute and not should_publish_from_env():
        return 0

    junit_path = _resolve_junit_path()
    if not junit_path.exists():
        logger.warning(
            "[TestRail] JUnit file missing at %s; cannot publish from JUnit fallback.",
            junit_path,
        )
        return 0

    records = _read_records_with_retry(junit_path)
    if not records:
        logger.warning(
            "[TestRail] JUnit at %s had no parsable <testcase> rows after waiting — "
            "publish skipped.",
            junit_path,
        )
        return 0

    breakdown: dict[str, int] = {}
    for record in records:
        breakdown[record["status"]] = breakdown.get(record["status"], 0) + 1
    logger.info(
        "[TestRail] JUnit source %s — %d testcase(s), parsed status counts: %s",
        junit_path,
        len(records),
        breakdown,
    )

    if is_report_mode():
        records, dropped = filter_executed(records)
        logger.info(
            "[TestRail] PUBLISH_MODE=report — keeping %d executed row(s); "
            "dropping %s.",
            len(records),
            summarize_dropped(dropped),
        )
        if not records:
            logger.warning(
                "[TestRail] PUBLISH_MODE=report and zero passed/failed rows in "
                "%s — nothing to publish.",
                junit_path,
            )
            return 0

    try:
        outcome = publish_records_to_testrail(records)
    except Exception as exc:
        logger.warning("[TestRail] JUnit fallback publish failed: %s", exc)
        return 1

    if outcome.published:
        logger.info(
            "[TestRail] Published %d result(s) to run %s (from JUnit).",
            outcome.published,
            outcome.run_id,
        )
    elif outcome.skipped_reason:
        logger.warning(
            "[TestRail] JUnit fallback did not publish: %s", outcome.skipped_reason
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
