"""Locators for the Android landing screen of TheApp.

Each locator is a ``(by, value)`` tuple, ready to pass to ``UserSimulations``.
Locator strings live ONLY in this module — never inline in screen / test files.
"""

from appium.webdriver.common.appiumby import AppiumBy

# Title in the action bar — the visible text "TheApp" (UiAutomator2 exposes it
# as `text`, not `content-desc`).
LANDING_TITLE = (AppiumBy.ANDROID_UIAUTOMATOR, 'new UiSelector().text("TheApp")')

# "Echo Box" tile on the landing screen.
ECHO_BOX_TILE = (AppiumBy.ACCESSIBILITY_ID, "Echo Box")

# "Login Screen" tile on the landing screen.
LOGIN_SCREEN_TILE = (AppiumBy.ACCESSIBILITY_ID, "Login Screen")
