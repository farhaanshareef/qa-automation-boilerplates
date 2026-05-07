"""Locators for the Android Echo Box screen of TheApp."""

from appium.webdriver.common.appiumby import AppiumBy

# Title of the Echo Box screen — visible text is "Echo Screen" (distinct from the
# row label "Echo Box" on the landing screen).
ECHO_BOX_TITLE = (AppiumBy.ANDROID_UIAUTOMATOR, 'new UiSelector().text("Echo Screen")')

# Input field for the message to be saved.
MESSAGE_INPUT = (AppiumBy.ACCESSIBILITY_ID, "messageInput")

# "Save" button.
SAVE_BUTTON = (AppiumBy.ACCESSIBILITY_ID, "messageSaveBtn")

# Element that displays the saved message — exposed as resource-id, not content-desc.
SAVED_MESSAGE = (AppiumBy.ANDROID_UIAUTOMATOR, 'new UiSelector().resourceId("savedMessage")')

# Back button in the action bar — content-desc is "Navigate Up" (capital U).
BACK_BUTTON = (AppiumBy.ACCESSIBILITY_ID, "Navigate Up")
