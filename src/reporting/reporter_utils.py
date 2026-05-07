"""Utilities shared by the TestRail and CQM pytest plugins.

Both plugins consume the *same* per-test record so we keep the conversion in
one place. The record is a normalised view of a pytest ``TestReport`` plus the
extracted TC-id (e.g. ``TC-MOBILE-001``).
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Iterable

import pytest

# Matches the TestRail / CQM test-case-id format used across BE-Automation,
# the JS branch, and now this Python branch. e.g. TC-MOBILE-001, TC-EBX-042.
TC_ID_RE = re.compile(r"\b[A-Z]+-[A-Z]+-\d+\b")

OUTCOME_PASSED = "passed"
OUTCOME_FAILED = "failed"
OUTCOME_SKIPPED = "skipped"


@dataclass
class TestRecord:
    """Plugin-friendly view of one pytest test execution."""

    nodeid: str               # e.g. tests/android/echobox/test_echo_box.py::TestEchoBoxAndroid::test_tc_mobile_001_echo_box_screen_opens_from_landing
    title: str                # human-readable display title (docstring first line OR funcname)
    outcome: str              # OUTCOME_PASSED / FAILED / SKIPPED
    duration_s: float         # call-phase duration in seconds
    error_message: str | None = None
    automation_ids: tuple[str, ...] = field(default_factory=tuple)

    @property
    def passed(self) -> bool:
        return self.outcome == OUTCOME_PASSED

    @property
    def failed(self) -> bool:
        return self.outcome == OUTCOME_FAILED

    @property
    def skipped(self) -> bool:
        return self.outcome == OUTCOME_SKIPPED


def _docstring_first_line(item: pytest.Item) -> str | None:
    func = getattr(item, "function", None)
    if func is None:
        return None
    doc = getattr(func, "__doc__", None) or ""
    for line in doc.splitlines():
        line = line.strip()
        if line:
            return line
    return None


def display_title(item: pytest.Item) -> str:
    """Pick the most user-meaningful title for ``item``.

    Order of preference:

      1. First non-blank line of the test function docstring (matches the JS
         branch where ``it('TC-MOBILE-001 ...')`` is the title).
      2. The pytest item name (e.g. ``test_tc_mobile_001_echo_box_opens``).
    """
    return _docstring_first_line(item) or item.name


def extract_automation_ids(item: pytest.Item, title_hint: str | None = None) -> tuple[str, ...]:
    """Extract every TC-id we can find for this test.

    Looks at:
      * the docstring (most reliable — matches JS contract)
      * the test function name (in case someone bakes the id into the name)
      * any ``@pytest.mark.tc("TC-MOBILE-001")`` markers (advanced usage)
    """
    candidates: set[str] = set()
    if title_hint:
        candidates.update(TC_ID_RE.findall(title_hint.upper()))
    candidates.update(TC_ID_RE.findall(item.name.upper()))
    func = getattr(item, "function", None)
    if func is not None:
        candidates.update(TC_ID_RE.findall((func.__doc__ or "").upper()))

    for marker in item.iter_markers(name="tc"):
        for arg in marker.args:
            candidates.update(TC_ID_RE.findall(str(arg).upper()))

    return tuple(sorted(candidates))


def from_pytest_report(item: pytest.Item, report: pytest.TestReport) -> TestRecord:
    """Convert a pytest call-phase report into a ``TestRecord``."""
    title = display_title(item)
    automation_ids = extract_automation_ids(item, title_hint=title)

    if report.passed:
        outcome = OUTCOME_PASSED
        error_message = None
    elif report.skipped:
        outcome = OUTCOME_SKIPPED
        error_message = _short_skip_reason(report)
    else:
        outcome = OUTCOME_FAILED
        error_message = _short_error(report)

    return TestRecord(
        nodeid=report.nodeid,
        title=title,
        outcome=outcome,
        duration_s=getattr(report, "duration", 0.0) or 0.0,
        error_message=error_message,
        automation_ids=automation_ids,
    )


def _short_error(report: pytest.TestReport) -> str:
    text = getattr(report, "longreprtext", None) or str(report.longrepr or "")
    text = text.strip()
    if not text:
        return "Test failed"
    if len(text) > 4000:
        return text[:4000] + "\n…(truncated)"
    return text


def _short_skip_reason(report: pytest.TestReport) -> str:
    if isinstance(report.longrepr, tuple) and len(report.longrepr) >= 3:
        return str(report.longrepr[2])
    return _short_error(report)


def filter_with_ids(records: Iterable[TestRecord]) -> list[TestRecord]:
    """Drop records that don't have at least one TC-id (TestRail can't post them)."""
    return [r for r in records if r.automation_ids]
