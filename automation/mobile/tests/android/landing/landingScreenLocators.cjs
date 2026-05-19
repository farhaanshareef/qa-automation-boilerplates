'use strict';

// Locators for the Android landing screen of TheApp.apk.
// All values are WebdriverIO selector strings — keep this file pure data.

module.exports = {
  landingScreenTitle: 'android=new UiSelector().text("TheApp")',

  // Navigation
  echoBoxNavigationLinkFromLanding: '~Echo Box'
};
