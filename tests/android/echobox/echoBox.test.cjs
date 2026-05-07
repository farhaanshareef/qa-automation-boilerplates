'use strict';

const EchoBoxScreen = require('./echoBoxScreen.cjs');

describe('Echo Box (Android)', () => {
  let echoBoxScreen;
  let uniqueString;

  before(() => {
    echoBoxScreen = new EchoBoxScreen();
  });

  beforeEach(() => {
    uniqueString = appium.generateUniqueString();
  });

  it('TC-MOBILE-001 Echo Box screen opens from landing screen', async () => {
    await echoBoxScreen.navigateToEchoBoxScreen();
    await echoBoxScreen.assertEchoBoxScreenTitle();
  });

  it('TC-MOBILE-002 Echo Box saves and echoes the entered message', async () => {
    await echoBoxScreen.navigateToEchoBoxScreen();
    await echoBoxScreen.sendDataToMessageInputTextBox(uniqueString);
    await echoBoxScreen.saveDataSentToMessageTextBox();
    await echoBoxScreen.assertSavedData(uniqueString);
  });

  it('TC-MOBILE-003 Navigate back from Echo Box to landing screen', async () => {
    await echoBoxScreen.navigateToEchoBoxScreen();
    await echoBoxScreen.navigateFromEchoBoxScreenToLandingScreen();
    await echoBoxScreen.assertLandingScreenTitle();
  });
});
