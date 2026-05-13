"""Publish-mode toggle for TestRail + CQM integrations.

Two modes, controlled by the ``PUBLISH_MODE`` env var:

* ``live`` (default, also when the var is unset):
    The pytest ``conftest.py`` ``pytest_sessionfinish`` hook publishes
    in-memory test outcomes to TestRail and CQM as soon as the session
    ends. The TestRail run is created **before** pytest runs and contains
    every active TC-ID found in ``tests/`` (today's behaviour).

* ``report``:
    The live conftest hook is dormant. After pytest finishes and the
    JUnit XML is on disk, the orchestrator
    (``scripts.testrail_execute``) creates the TestRail run from the
    JUnit XML — the run contains **only** the TC-IDs that actually
    executed — then both ``scripts.testrail_publish_from_junit`` and
    ``scripts.cqm_publish_from_junit`` publish results, filtering down
    to the executed-status whitelist (``passed`` / ``failed`` /
    ``rate_limited``). Anything else (skipped, untested, missing from
    the XML) stays Untested in TestRail and is not inserted into CQM.

Why: in report mode, half-finished or partially-skipped sessions never
publish noisy "in-progress" rows. The JUnit XML is the single source of
truth for what counts as "executed".

This module is intentionally framework-agnostic — no pytest, TestRail,
or CQM imports — so the FE / Mobile layers can vendor it verbatim.
"""
from __future__ import annotations

import os
from typing import Iterable, Sequence

#: Statuses that count as "really executed" — a real outcome worth
#: publishing. ``rate_limited`` is included because it represents a real
#: API outcome (HTTP 429) of an executed test, conceptually a failure.
EXECUTED_STATES: frozenset[str] = frozenset({"passed", "failed", "rate_limited"})

#: Statuses we explicitly drop in report mode (informational, not exhaustive
#: — anything not in ``EXECUTED_STATES`` is dropped).
NON_EXECUTED_STATES: frozenset[str] = frozenset(
    {"skipped", "pending", "skip", "untested", "in_progress", "blocked"}
)

_REPORT_MODE_VALUES: frozenset[str] = frozenset({"report", "deferred", "junit"})
_LIVE_MODE_VALUES: frozenset[str] = frozenset({"", "live", "default", "off"})


def resolve_mode() -> str:
    """Return the normalized publish mode: ``"live"`` or ``"report"``.

    Anything outside the recognized aliases falls back to ``"live"`` so a
    typo never silently disables publishing.
    """
    raw = (os.environ.get("PUBLISH_MODE") or "").strip().lower()
    if raw in _REPORT_MODE_VALUES:
        return "report"
    if raw in _LIVE_MODE_VALUES:
        return "live"
    return "live"


def is_report_mode() -> bool:
    return resolve_mode() == "report"


def is_live_mode() -> bool:
    return resolve_mode() == "live"


def filter_executed(
    records: Iterable[dict],
) -> tuple[list[dict], list[dict]]:
    """Split ``records`` into ``(executed, dropped)``.

    In **live** mode no filtering happens — returns ``(records, [])`` —
    because the existing publishers already handle skipped TestRail rows
    correctly and the live hook is the source of truth.

    In **report** mode only records whose ``status`` is in
    :data:`EXECUTED_STATES` are kept. Everything else is dropped so
    untested / waiting / skipped tests never reach TestRail or CQM.
    """
    records_list = list(records)
    if not is_report_mode():
        return records_list, []

    executed: list[dict] = []
    dropped: list[dict] = []
    for record in records_list:
        status = (record.get("status") or "").strip().lower()
        if status in EXECUTED_STATES:
            executed.append(record)
        else:
            dropped.append(record)
    return executed, dropped


def summarize_dropped(dropped: Sequence[dict]) -> str:
    """Human-readable breakdown of dropped statuses for log lines."""
    if not dropped:
        return "0"
    counts: dict[str, int] = {}
    for record in dropped:
        status = (record.get("status") or "unknown").strip().lower() or "unknown"
        counts[status] = counts.get(status, 0) + 1
    parts = ", ".join(f"{name}={count}" for name, count in sorted(counts.items()))
    return f"{len(dropped)} ({parts})"


__all__ = [
    "EXECUTED_STATES",
    "NON_EXECUTED_STATES",
    "filter_executed",
    "is_live_mode",
    "is_report_mode",
    "resolve_mode",
    "summarize_dropped",
]
