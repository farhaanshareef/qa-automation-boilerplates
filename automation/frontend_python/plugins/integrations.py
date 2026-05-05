"""Registers TestRail result publishing + CQM session reporting after pytest."""

from __future__ import annotations

import inspect
import re
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

from integrations.cqm.reporter import CqmSessionReporter
from integrations.testrail.pytest_publish import PytestTestRailCollector
from paths import repo_root

_PKG = Path(__file__).resolve().parents[1]

_AUTOMATION_ID = re.compile(r"[A-Z]+-[A-Z]+-\d+")


class AutomationIntegrationsPlugin:
    """Single registration point for TestRail + CQM (mirrors Playwright reporter list)."""

    def __init__(self) -> None:
        self._testrail = PytestTestRailCollector()
        self._cqm = CqmSessionReporter()

    def pytest_sessionstart(self, session: Any) -> None:
        self._cqm.pytest_sessionstart()

    def pytest_runtest_setup(self, item: Any) -> None:
        doc = inspect.getdoc(item.obj) or ""
        extra = _AUTOMATION_ID.findall(doc)
        if extra:
            self._testrail.register_case_ids_for_node(item.nodeid, extra)

    def pytest_runtest_logreport(self, report: Any) -> None:
        if report.when != "call":
            return
        longrepr = str(getattr(report, "longreprtext", "") or "")
        self._testrail.add_report(
            nodeid=getattr(report, "nodeid", ""),
            when=report.when,
            outcome=report.outcome,
            duration=float(getattr(report, "duration", 0.0) or 0.0),
            longrepr=longrepr,
            user_properties=list(getattr(report, "user_properties", []) or []),
        )
        self._cqm.pytest_runtest_logreport(report)

    def pytest_sessionfinish(self, session: Any, exitstatus: int) -> None:
        self._cqm.pytest_sessionfinish(session, exitstatus)
        self._testrail.publish_if_enabled()


def pytest_configure(config: Any) -> None:
    load_dotenv(repo_root() / ".env", override=False)
    load_dotenv(_PKG / ".env", override=False)
    config.pluginmanager.register(AutomationIntegrationsPlugin(), "automation_integrations")
