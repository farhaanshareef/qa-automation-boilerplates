'use strict';

// Page object for the iOS landing screen of UIKitCatalog.app.

const locators = require('./landingScreenLocators.cjs');

class LandingScreen {
  // ---- USER ACTIONS -------------------------------------------------------

  async navigateToAlertViewsScreen() {
    await appium.click(locators.alertViewsNavigationFromLandingScreen);
  }

  // ---- ASSERTIONS ---------------------------------------------------------

  async assertLandingScreenTitle() {
    const ok = await appium.isDisplayed(locators.landingScreenTitle);
    if (!ok) throw new Error('Landing screen title not displayed');
  }
}

module.exports = LandingScreen;
