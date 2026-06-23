"""Root conftest — bootstrap for the API test suite.

* Adds ``automation/api/`` to ``sys.path`` so sibling packages resolve.
* Loads ``.env`` via ``python-dotenv`` (search order mirrors the JS reference).
* Captures one ``RecordedTest`` per test so the TestRail / CQM publishers can
  push results at end-of-session — gated on ``TESTRAIL_INTEGRATION`` /
  ``CQM_INTEGRATION`` env vars (off by default).
"""
from __future__ import annotations

import logging
import pathlib
import sys
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Iterable


def _utc_now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)

import dotenv
import pytest

_API_ROOT = pathlib.Path(__file__).resolve().parent

if str(_API_ROOT) not in sys.path:
    sys.path.insert(0, str(_API_ROOT))

_env_candidates = [
    _API_ROOT / ".env",
    _API_ROOT / ".env.local",
    _API_ROOT.parent / "shared" / "config" / ".env",
    _API_ROOT.parent.parent / ".env",
]
for candidate in _env_candidates:
    if candidate.is_file():
        dotenv.load_dotenv(candidate)
        break

import requests

from settings import has_reqres_api_key, reqres_api_key, reqres_base_url

logger = logging.getLogger(__name__)


def _probe_live_reqres() -> tuple[bool, str]:
    if not has_reqres_api_key():
        return False, "REQRES_API_KEY is not set in automation/api/.env"
    try:
        base = reqres_base_url()
    except Exception as exc:
        return False, str(exc)
    try:
        response = requests.get(
            f"{base}/api/users/2",
            timeout=5,
            headers={"x-api-key": reqres_api_key()},
        )
    except requests.RequestException as exc:
        return False, f"unreachable: {exc.__class__.__name__}: {exc}"
    if response.status_code == 401:
        return False, "401 — API key rejected"
    return True, "ok"


_LIVE_OK, _LIVE_REASON = _probe_live_reqres()


def pytest_collection_modifyitems(items: list[pytest.Item]) -> None:
    if _LIVE_OK:
        return
    skip_live = pytest.mark.skip(reason=f"live reqres.in unavailable ({_LIVE_REASON})")
    for item in items:
        if "live" in item.keywords:
            item.add_marker(skip_live)


@dataclass
class _RecordedTest:
    """Per-test outcome captured by the pytest reporting hook."""

    nodeid: str
    full_title: str
    file_path: str
    status: str = "passed"
    duration_ms: float = 0.0
    error_message: str = ""
    started_at: datetime = field(default_factory=_utc_now)
    ended_at: datetime = field(default_factory=_utc_now)
    recorded_at: datetime = field(default_factory=_utc_now)

    def to_publish_record(self) -> dict:
        return {
            "title": self.nodeid.rsplit("::", 1)[-1],
            "full_title": self.full_title,
            "status": self.status,
            "duration_ms": self.duration_ms,
            "error_message": self.error_message,
            "file_path": self.file_path,
            "started_at": self.started_at,
            "ended_at": self.ended_at,
            "recorded_at": self.recorded_at,
        }


_RECORDED: dict[str, _RecordedTest] = {}
_SESSION_START = _utc_now()


def _full_title_from_item(item: pytest.Item) -> str:
    """Prefer the docstring's first line so the TC-ID prefix is captured."""
    obj = getattr(item, "obj", None)
    if obj is not None:
        doc = getattr(obj, "__doc__", None)
        if doc:
            first_line = doc.strip().split("\n", 1)[0].strip()
            if first_line:
                return first_line
    return item.nodeid.rsplit("::", 1)[-1]


@pytest.hookimpl(hookwrapper=True, tryfirst=True)
def pytest_runtest_makereport(item: pytest.Item, call: pytest.CallInfo):
    outcome = yield
    report: pytest.TestReport = outcome.get_result()
    # Capture each phase but only finalize on the call (or setup/teardown failure).
    if report.when == "setup" and report.failed:
        _record(item, report, status="failed")
    elif report.when == "call":
        if report.skipped:
            _record(item, report, status="skipped")
        elif report.failed:
            _record(item, report, status="failed")
        else:
            _record(item, report, status="passed")
    elif report.when == "teardown" and report.failed and item.nodeid not in _RECORDED:
        _record(item, report, status="failed")


def _record(item: pytest.Item, report: pytest.TestReport, *, status: str) -> None:
    started_at = (
        datetime.fromtimestamp(report.start, tz=timezone.utc).replace(tzinfo=None)
        if getattr(report, "start", 0)
        else _utc_now()
    )
    ended_at = (
        datetime.fromtimestamp(report.stop, tz=timezone.utc).replace(tzinfo=None)
        if getattr(report, "stop", 0)
        else started_at
    )

    rec = _RecordedTest(
        nodeid=item.nodeid,
        full_title=_full_title_from_item(item),
        file_path=str(item.path) if hasattr(item, "path") else item.nodeid.split("::", 1)[0],
        status=status,
        duration_ms=float(report.duration or 0) * 1000.0,
        error_message=_extract_error_message(report) if status != "passed" else "",
        started_at=started_at,
        ended_at=ended_at,
    )
    _RECORDED[item.nodeid] = rec


def _extract_error_message(report: pytest.TestReport) -> str:
    longrepr = getattr(report, "longreprtext", None) or str(getattr(report, "longrepr", ""))
    return longrepr[:4000] if longrepr else ""


def pytest_sessionfinish(session: pytest.Session, exitstatus: int) -> None:
    records = list(_RECORDED.values())
    _maybe_publish_testrail(records)
    _maybe_publish_cqm(records)


def _maybe_publish_testrail(records: Iterable[_RecordedTest]) -> None:
    from testrail.publish import publish_records_to_testrail, should_publish_from_env
    from utils.publish_mode import is_report_mode

    if not should_publish_from_env():
        return

    if is_report_mode():
        # Report mode: the JUnit XML is the source of truth and
        # `scripts.testrail_publish_from_junit` will publish from it
        # AFTER `scripts.testrail_create_run --from-junit` has built a
        # run sized to the executed set. The live hook stays dormant so
        # we do not race the report-driven publisher.
        print("================ TESTRAIL REPORT ================")
        print(
            "[TestRail] Live publish skipped (PUBLISH_MODE=report); "
            "deferred to JUnit step."
        )
        print("================ TESTRAIL REPORT ================")
        return

    print("================ TESTRAIL REPORT ================")
    publish_records = [rec.to_publish_record() for rec in records]
    try:
        outcome = publish_records_to_testrail(publish_records)
    except Exception as exc:
        print(f"[TestRail] publish failed: {exc}")
        print("================ TESTRAIL REPORT ================")
        return

    if outcome.published:
        print(
            f"[TestRail] Published {outcome.published} result(s) to "
            f"run {outcome.run_id}."
        )
    elif outcome.skipped_reason:
        print(f"[TestRail] publish skipped: {outcome.skipped_reason}")
    print("================ TESTRAIL REPORT ================")


def _maybe_publish_cqm(records: Iterable[_RecordedTest]) -> None:
    from cqm.reporter import publish_records_to_cqm
    from cqm.utils import cqm_enabled
    from utils.publish_mode import is_report_mode

    if not cqm_enabled():
        return

    if is_report_mode():
        # Report mode: defer to `scripts.cqm_publish_from_junit`, which
        # reads the same JUnit XML the TestRail report-mode publisher
        # uses and applies the same passed/failed-only filter.
        print(
            "[CQM] Live publish skipped (PUBLISH_MODE=report); "
            "deferred to JUnit step."
        )
        return

    publish_records = [rec.to_publish_record() for rec in records]
    try:
        publish_records_to_cqm(publish_records, started_at=_SESSION_START)
    except Exception as exc:  # last-resort guard — never break the test session
        logger.warning("[CQM] publish failed: %s", exc)
