"""Locators for the iOS landing screen of UIKitCatalog.app."""

from appium.webdriver.common.appiumby import AppiumBy

# Title bar of the landing screen.
LANDING_TITLE = (
    AppiumBy.IOS_PREDICATE,
    'name == "UIKitCatalog" AND type == "XCUIElementTypeNavigationBar"',
)

# "Alert Views" cell.
ALERT_VIEWS_CELL = (AppiumBy.ACCESSIBILITY_ID, "Alert Views")

# "Action Sheets" cell.
ACTION_SHEETS_CELL = (AppiumBy.ACCESSIBILITY_ID, "Action Sheets")
