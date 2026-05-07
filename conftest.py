"""Project-root conftest.

This file is auto-discovered by pytest; everything declared here applies to the
entire suite.

Responsibilities:

  * Load `.env` so reporter modules and tests see env vars.
  * Register the TestRail and CQM pytest plugins so their hooks fire.
  * Capture the per-test outcome and feed it into both reporters.
  * Take a screenshot when a test fails.
"""

from __future__ import annotations

from typing import Any

import pytest

from src.reporting.cqm.cqm_plugin import CqmPlugin
from src.reporting.env_loader import load_env
from src.reporting.testrail.testrail_plugin import TestRailPlugin
from src.utilities.screenshot import take_failure_screenshot


def pytest_configure(config: pytest.Config) -> None:
    load_env()
    # Plugins decide internally whether to publish (env-gated). Registering them
    # unconditionally keeps the conftest dumb and consistent with the JS branch
    # where the reporters are always wired in `wdio.*.conf.cjs`.
    config.pluginmanager.register(TestRailPlugin(), "testrail-plugin")
    config.pluginmanager.register(CqmPlugin(), "cqm-plugin")


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item: pytest.Item, call: pytest.CallInfo[Any]):
    """Capture phase outcome and attach a screenshot on call-phase failure."""
    outcome = yield
    report = outcome.get_result()
    # Only act on the actual test body; ignore setup/teardown screenshots.
    if report.when == "call" and report.failed:
        driver = item.funcargs.get("driver")
        if driver is not None:
            take_failure_screenshot(driver, item.nodeid)
