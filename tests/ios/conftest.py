"""iOS-specific pytest fixtures.

Same per-module driver lifecycle as Android. The reset between tests uses
``terminate_app`` + ``activate_app`` because XCUITest re-presents the root view
controller automatically — there is no per-activity concept like Android.

NOTE: These tests will only run on macOS with Xcode + an iOS simulator.
``pytest tests/ios`` on Windows will fail at session creation because the
XCUITest driver can't build/sign WebDriverAgent.
"""

from __future__ import annotations

from typing import Iterator

import pytest
from appium import webdriver
from appium.options.ios import XCUITestOptions
from selenium.common.exceptions import WebDriverException

from src.reporting.env_loader import env, env_int, project_root
from src.utilities.logger import log


def _build_options() -> XCUITestOptions:
    app_path = env("IOS_APP_PATH", "apps/UIKitCatalog.app")
    abs_app = str((project_root() / app_path).resolve())

    options = XCUITestOptions()
    options.platform_name = "iOS"
    options.platform_version = env("IOS_PLATFORM_VERSION", "17.5")
    options.device_name = env("IOS_DEVICE_NAME", "iPhone 15")
    options.automation_name = "XCUITest"
    options.app = abs_app
    options.bundle_id = env("IOS_BUNDLE_ID", "com.example.apple-samplecode.UIKitCatalog")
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
    bundle_id = env("IOS_BUNDLE_ID", "com.example.apple-samplecode.UIKitCatalog")
    try:
        driver.terminate_app(bundle_id)
        driver.activate_app(bundle_id)
    except WebDriverException:
        pass
