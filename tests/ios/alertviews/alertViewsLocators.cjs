'use strict';

// Locators for the iOS Alert Views screen.

module.exports = {
  alertViewsScreenTitle:
    '-ios predicate string:name == "Alert Views" AND type == "XCUIElementTypeNavigationBar"',

  // Alert styles
  alertViewsSimpleAlert: '~Simple',
  alertViewsOkayCancelAlert: '~Okay / Cancel',
  alertViewsOtherAlert: '~Other',
  alertViewsTextEntryAlert: '~Text Entry',
  alertViewsSecureTextEntryAlert: '~Secure Text Entry',

  // Simple alert dialog
  alertViewsSimpleAlertContainer:
    '-ios predicate string:name == "A Short Title Is Best" AND label == "A Short Title Is Best" AND type == "XCUIElementTypeAlert"',
  alertViewsSimpleAlertTitle:
    '//XCUIElementTypeStaticText[@name="A Short Title Is Best"]',
  alertViewsSimpleAlertMessage:
    '//XCUIElementTypeStaticText[@name="A message should be a short, complete sentence."]',
  alertViewsSimpleAlertOKButton: '//XCUIElementTypeButton[@name="OK"]',

  // Navigate back to landing
  navigateBackFromAlertViewsToLandingScreenButton:
    '//XCUIElementTypeButton[@name="UIKitCatalog"]'
};
