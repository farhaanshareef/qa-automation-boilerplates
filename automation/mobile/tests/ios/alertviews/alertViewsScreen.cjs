'use strict';

// Page object for the iOS Alert Views screen. Inherits from LandingScreen so
// tests can reach back to landing-level helpers without composing two objects.

const LandingScreen = require('../landing/landingScreen.cjs');
const locators = require('./alertViewsLocators.cjs');

class AlertViewsScreen extends LandingScreen {
  // ---- USER ACTIONS -------------------------------------------------------

  async tapSimpleAlertStyleOnAlertViewsScreen() {
    await appium.click(locators.alertViewsSimpleAlert);
  }

  async tapSimpleAlertOKButton() {
    await appium.click(locators.alertViewsSimpleAlertOKButton);
  }

  async navigateFromAlertViewsScreenToLandingScreen() {
    await appium.click(locators.navigateBackFromAlertViewsToLandingScreenButton);
  }

  // ---- ASSERTIONS ---------------------------------------------------------

  async assertAlertViewsScreenTitle() {
    const ok = await appium.isDisplayed(locators.alertViewsScreenTitle);
    if (!ok) throw new Error('Alert Views screen title not displayed');
  }

  async assertSimpleAlertView() {
    const checks = [
      locators.alertViewsSimpleAlertContainer,
      locators.alertViewsSimpleAlertTitle,
      locators.alertViewsSimpleAlertMessage,
      locators.alertViewsSimpleAlertOKButton
    ];
    for (const sel of checks) {
      const ok = await appium.isDisplayed(sel);
      if (!ok) throw new Error(`Simple alert element not displayed: ${sel}`);
    }
  }

  async assertSimpleAlertViewNotPresent() {
    const present = await appium.isDisplayed(locators.alertViewsSimpleAlertContainer, { timeout: 2000 });
    if (present) throw new Error('Simple alert is still present (expected dismissed)');
  }
}

module.exports = AlertViewsScreen;
