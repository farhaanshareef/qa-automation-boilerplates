'use strict';

// Page object for the Android landing screen.
// Other feature screens that are reachable FROM the landing screen extend this
// class so they inherit the navigation + assertion helpers (mirrors the
// inheritance pattern used in iOS LandingScreen).

const locators = require('./landingScreenLocators.cjs');

class LandingScreen {
  // ---- USER ACTIONS -------------------------------------------------------

  async navigateToEchoBoxScreen() {
    await appium.click(locators.echoBoxNavigationLinkFromLanding);
  }

  // ---- ASSERTIONS ---------------------------------------------------------

  async assertLandingScreenTitle() {
    const ok = await appium.isDisplayed(locators.landingScreenTitle);
    if (!ok) throw new Error('Landing screen title not displayed');
  }
}

module.exports = LandingScreen;
