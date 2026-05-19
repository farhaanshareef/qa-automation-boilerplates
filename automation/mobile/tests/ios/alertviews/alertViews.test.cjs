'use strict';

const AlertViewsScreen = require('./alertViewsScreen.cjs');

describe('Alert Views (iOS)', () => {
  let alertViewsScreen;

  before(() => {
    alertViewsScreen = new AlertViewsScreen();
  });

  it('TC-MOBILE-101 Alert Views screen opens from landing screen', async () => {
    await alertViewsScreen.navigateToAlertViewsScreen();
    await alertViewsScreen.assertAlertViewsScreenTitle();
  });

  it('TC-MOBILE-102 Simple alert opens, dismisses with OK', async () => {
    await alertViewsScreen.navigateToAlertViewsScreen();
    await alertViewsScreen.tapSimpleAlertStyleOnAlertViewsScreen();
    await alertViewsScreen.assertSimpleAlertView();
    await alertViewsScreen.tapSimpleAlertOKButton();
    await alertViewsScreen.assertSimpleAlertViewNotPresent();
  });

  it('TC-MOBILE-103 Navigate back from Alert Views to landing screen', async () => {
    await alertViewsScreen.navigateToAlertViewsScreen();
    await alertViewsScreen.navigateFromAlertViewsScreenToLandingScreen();
    await alertViewsScreen.assertLandingScreenTitle();
  });
});
