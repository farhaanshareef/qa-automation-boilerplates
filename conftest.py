"""Pytest + Playwright fixtures (repo root). Optional legacy integrations; JSON report enrichment for TestRail."""

from __future__ import annotations

import math
import os
import subprocess
import sys
from pathlib import Path

import pytest
from dotenv import load_dotenv

pytest_plugins = ["pytest_playwright"]

_ROOT = Path(__file__).resolve().parent
_FRONTEND_PY = _ROOT / "automation" / "frontend_python"

# nodeid -> numeric TestRail case id from @pytest.mark.testrail(case_id=...)
_NODE_TESTRAIL_CASE_IDS: dict[str, int] = {}


def _truthy_env(name: str, default: bool = False) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in ("1", "true", "yes", "on")


def pytest_configure(config: pytest.Config) -> None:
    load_dotenv(_ROOT / ".env", override=False)
    config.addinivalue_line(
        "markers",
        "testrail(case_id): associate test with TestRail numeric case id (for JSON report + reporting.py)",
    )
    # Ensure JSON output exists for post-pytest reporting automation.
    if hasattr(config.option, "json_report"):
        auto_json = _truthy_env("PYTEST_AUTO_JSON_REPORT", default=True)
        if auto_json:
            config.option.json_report = True
            config.option.json_report_file = os.environ.get(
                "PYTEST_JSON_REPORT_FILE",
                str(_ROOT / "reports" / "test_summary.json"),
            )

    legacy = os.environ.get("PYTEST_LEGACY_INTEGRATIONS", "").strip().lower() in ("1", "true", "yes")
    if legacy and _FRONTEND_PY.is_dir():
        fp = str(_FRONTEND_PY)
        if fp not in sys.path:
            sys.path.insert(0, fp)
        load_dotenv(_FRONTEND_PY / ".env", override=False)
        from plugins.integrations import AutomationIntegrationsPlugin

        config.pluginmanager.register(AutomationIntegrationsPlugin(), "automation_integrations")


def pytest_sessionstart(session: pytest.Session) -> None:
    _NODE_TESTRAIL_CASE_IDS.clear()


def pytest_runtest_setup(item: pytest.Item) -> None:
    marker = item.get_closest_marker("testrail")
    if marker is None:
        return
    case_id = marker.kwargs.get("case_id")
    if case_id is None and marker.args:
        case_id = marker.args[0]
    if case_id is not None:
        _NODE_TESTRAIL_CASE_IDS[item.nodeid] = int(case_id)


def _status_id_for_outcome(outcome: str) -> int:
    if outcome == "passed":
        return 1
    if outcome == "skipped":
        return 2
    return 5


def _comment_for_test(test_entry: dict, outcome: str) -> str:
    nodeid = test_entry.get("nodeid", "")
    if outcome == "passed":
        return f"Automated test passed.\n\nTest: {nodeid}"
    call = test_entry.get("call") or {}
    msg = ""
    crash = call.get("crash")
    if isinstance(crash, dict):
        msg = str(crash.get("message") or "")
    if not msg:
        msg = str(call.get("longrepr") or "No error details available.")
    return f"Automated test {outcome}.\n\nTest: {nodeid}\n\nError:\n{msg}"


@pytest.hookimpl(optionalhook=True)
def pytest_json_modifyreport(json_report: dict) -> None:
    """Inject ``results`` for ``testrail.reporting.create_run_and_add_results`` (marker-driven case IDs)."""
    tests = json_report.get("tests") or []
    results: list[dict] = []
    for t in tests:
        nodeid = t.get("nodeid") or ""
        case_id = _NODE_TESTRAIL_CASE_IDS.get(nodeid)
        if case_id is None:
            continue
        outcome = str(t.get("outcome") or "unknown")
        call = t.get("call") or {}
        dur_s = float(call.get("duration") or 0.0)
        elapsed = f"{max(1, int(math.ceil(dur_s)))}s"
        results.append(
            {
                "case_id": case_id,
                "status_id": _status_id_for_outcome(outcome),
                "comment": _comment_for_test(t, outcome),
                "elapsed": elapsed,
            }
        )
    json_report["results"] = results


def pytest_terminal_summary(terminalreporter: pytest.TerminalReporter, exitstatus: int, config: pytest.Config) -> None:
    """Auto-publish TestRail + CQM after tests complete (can be disabled via env)."""
    if hasattr(config, "workerinput"):
        return
    if not _truthy_env("PYTEST_AUTO_PUSH_REPORTING", default=True):
        return
    report_json = _ROOT / "reports" / "test_summary.json"
    if not report_json.exists():
        terminalreporter.write_line(
            "[auto-reporting] Skipped: reports/test_summary.json not found. "
            "Run with --json-report or keep PYTEST_AUTO_JSON_REPORT enabled."
        )
        return
    cmd = [sys.executable, str(_ROOT / "scripts" / "post_pytest_reporting.py")]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    terminalreporter.write_sep("-", "Auto Reporting (TestRail + CQM)")
    output = (proc.stdout or "") + (proc.stderr or "")
    terminalreporter.write_line(output.strip() or "(no output)")
    if proc.returncode != 0:
        terminalreporter.write_line(f"[auto-reporting] post_pytest_reporting failed with code {proc.returncode}")


@pytest.fixture(scope="session")
def browser_context_args(browser_context_args: dict) -> dict:
    base = (os.environ.get("BASE_URL") or os.environ.get("E2E_BASE_URL") or "").strip()
    if not base:
        pytest.skip("Set BASE_URL (or E2E_BASE_URL) in .env for Playwright UI tests.")
    return {**browser_context_args, "base_url": base}


@pytest.fixture(scope="session")
def app_env():
    from config.env import load_app_env

    return load_app_env()


@pytest.fixture
def login_page(page):
    from pages.login_page import LoginPage

    return LoginPage(page)


@pytest.fixture
def admin_page(page):
    from pages.admin_page import AdminPage

    return AdminPage(page)


@pytest.fixture
def pim_page(page):
    from pages.pim_page import PimPage

    return PimPage(page)


@pytest.fixture
def buzz_page(page):
    from pages.buzz_page import BuzzPage

    return BuzzPage(page)


@pytest.fixture
def change_password_page(page):
    from pages.change_password_page import ChangePasswordPage

    return ChangePasswordPage(page)
