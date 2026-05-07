"""Locators for the iOS Alert Views screen of UIKitCatalog.app."""

from appium.webdriver.common.appiumby import AppiumBy

# Title bar of the Alert Views screen.
ALERT_VIEWS_TITLE = (
    AppiumBy.IOS_PREDICATE,
    'name == "Alert Views" AND type == "XCUIElementTypeNavigationBar"',
)

# "Simple" cell — opens a basic alert.
SIMPLE_ALERT_CELL = (AppiumBy.ACCESSIBILITY_ID, "Simple")

# "OK" button on the resulting alert.
OK_BUTTON = (AppiumBy.IOS_PREDICATE, 'type == "XCUIElementTypeButton" AND name == "OK"')

# Back button to UIKitCatalog landing.
BACK_BUTTON = (AppiumBy.XPATH, '//XCUIElementTypeButton[@name="UIKitCatalog"]')
