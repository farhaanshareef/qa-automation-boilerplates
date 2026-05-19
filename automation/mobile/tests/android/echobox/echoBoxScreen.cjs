'use strict';

// Page object for the Android Echo Box screen. Inherits from LandingScreen so
// tests can call `assertLandingScreenTitle()` after navigating back without
// composing two page objects.

const LandingScreen = require('../landing/landingScreen.cjs');
const locators = require('./echoBoxLocators.cjs');

class EchoBoxScreen extends LandingScreen {
  // ---- USER ACTIONS -------------------------------------------------------

  async sendDataToMessageInputTextBox(text) {
    await appium.click(locators.echoBoxMessageInputTextBox);
    await appium.clear(locators.echoBoxMessageInputTextBox);
    await appium.sendKeys(locators.echoBoxMessageInputTextBox, text);
  }

  async saveDataSentToMessageTextBox() {
    await appium.click(locators.echoBoxMessageInputSaveButton);
  }

  async navigateFromEchoBoxScreenToLandingScreen() {
    await appium.click(locators.navigateBackFromEchoBoxToLandingScreenButton);
  }

  // ---- ASSERTIONS ---------------------------------------------------------

  async assertEchoBoxScreenTitle() {
    const ok = await appium.isDisplayed(locators.echoBoxScreenTitle);
    if (!ok) throw new Error('Echo Box screen title not displayed');
  }

  async assertSavedData(expected) {
    const actual = await appium.getText(locators.echoBoxSavedMessage);
    if (actual !== expected) {
      throw new Error(`Expected savedMessage to be "${expected}" but got "${actual}"`);
    }
  }
}

module.exports = EchoBoxScreen;
