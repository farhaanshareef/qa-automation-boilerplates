"""Android-specific pytest fixtures.

The driver is created once per **module** (test file) and reset between
individual tests — same trade-off the JS branch made: cheap per-test reset via
``mobile: startActivity``, full session creation only when the file changes.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Iterator

import pytest
from appium import webdriver
from appium.options.android import UiAutomator2Options
from selenium.common.exceptions import WebDriverException

from src.reporting.env_loader import env, env_int, project_root
from src.utilities.logger import log


def _normalise_activity(activity: str | None, pkg: str | None) -> str | None:
    """Strip a leading dot if it would re-prepend the package.

    Android resolves activity names beginning with '.' relative to ``appPackage``.
    So ``.MainActivity`` under ``com.appiumpro.the_app`` becomes
    ``com.appiumpro.the_app.MainActivity``. But a fully-qualified name with an
    accidental leading dot (``.com.appiumpro.the_app.MainActivity``) becomes
    ``com.appiumpro.the_app.com.appiumpro.the_app.MainActivity`` — bogus.
    """
    if not activity or not pkg:
        return activity
    activity = activity.strip()
    if activity.startswith(f".{pkg}."):
        return activity[1:]
    return activity


def _build_options() -> UiAutomator2Options:
    pkg = env("ANDROID_APP_PACKAGE", "com.appiumpro.the_app")
    activity = _normalise_activity(
        env("ANDROID_APP_ACTIVITY", "com.appiumpro.the_app.MainActivity"), pkg
    )
    app_path = env("ANDROID_APP_PATH", "apps/TheApp.apk")
    abs_app = str((project_root() / app_path).resolve())

    options = UiAutomator2Options()
    options.platform_name = "Android"
    options.platform_version = env("ANDROID_PLATFORM_VERSION", "14")
    options.device_name = env("ANDROID_DEVICE_NAME", "emulator-5554")
    options.automation_name = "UiAutomator2"
    options.app = abs_app
    options.app_package = pkg
    options.app_activity = activity
    # Safety net: accept whatever activity the launcher resolves to.
    options.set_capability("appium:appWaitActivity", "*")
    options.auto_grant_permissions = True
    options.no_reset = False
    options.full_reset = False
    options.new_command_timeout = 240
    return options


@pytest.fixture(scope="module")
def driver() -> Iterator[webdriver.Remote]:
    options = _build_options()
    appium_url = (
        f"http://{env('APPIUM_HOST', '127.0.0.1')}:{env_int('APPIUM_PORT', 4723)}"
    )
    log.info(f"Connecting to Appium at {appium_url}")
    drv = webdriver.Remote(command_executor=appium_url, options=options)
    try:
        yield drv
    finally:
        try:
            drv.quit()
        except WebDriverException:
            pass


@pytest.fixture(autouse=True)
def reset_app(driver) -> None:
    """Reset to the launch activity before each test.

    ``terminate_app`` + ``activate_app`` only foregrounds an existing process; on
    Android we explicitly re-trigger MainActivity via ``mobile: startActivity``
    so each test starts on the landing screen. Mirrors the JS branch's
    ``afterTest`` hook exactly.
    """
    pkg = env("ANDROID_APP_PACKAGE", "com.appiumpro.the_app")
    activity = _normalise_activity(
        env("ANDROID_APP_ACTIVITY", "com.appiumpro.the_app.MainActivity"), pkg
    )
    try:
        driver.terminate_app(pkg)
        driver.execute_script(
            "mobile: startActivity",
            {"component": f"{pkg}/{activity}"},
        )
    except WebDriverException:
        try:
            driver.activate_app(pkg)
        except WebDriverException:
            pass
