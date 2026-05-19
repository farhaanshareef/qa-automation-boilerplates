'use strict';

// Locators for the iOS landing screen of UIKitCatalog.app.

module.exports = {
  landingScreenTitle:
    '-ios predicate string:name == "UIKitCatalog" AND type == "XCUIElementTypeNavigationBar"',

  // Navigation
  alertViewsNavigationFromLandingScreen:
    '//XCUIElementTypeStaticText[@name="Alert Views"]'
};
