'use strict';

// Locators for the Android Echo Box screen.

module.exports = {
  echoBoxScreenTitle: 'android=new UiSelector().text("Echo Screen")',
  echoBoxMessageInputTextBox: '~messageInput',
  echoBoxMessageInputSaveButton: '~messageSaveBtn',
  echoBoxSavedMessage: 'android=new UiSelector().resourceId("savedMessage")',

  // Navigation back to landing
  navigateBackFromEchoBoxToLandingScreenButton: '~Navigate Up'
};
