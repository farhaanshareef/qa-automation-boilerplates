'use strict';

// WebdriverIO config for the iOS Appium suite.
// Run with: `npm run ios` — REQUIRES macOS + Xcode.

require('./src/reporting/envLoader.cjs');
const path = require('node:path');
const TestRailReporter = require('./src/reporting/testrail/testRailReporter.cjs');
const CqmReporter = require('./src/reporting/cqm/cqmReporter.cjs');
const { afterTestScreenshot } = require('./src/utilities/screenshot.cjs');

const APPIUM_HOST = process.env.APPIUM_HOST || '127.0.0.1';
const APPIUM_PORT = Number(process.env.APPIUM_PORT) || 4723;

exports.config = {
  runner: 'local',
  hostname: APPIUM_HOST,
  port: APPIUM_PORT,
  path: '/',
  waitforTimeout: 15000,
  connectionRetryTimeout: 120000,
  connectionRetryCount: 3,
  logLevel: 'info',
  outputDir: path.resolve(__dirname, 'reports'),

  specs: ['./tests/ios/**/*.test.cjs'],
  exclude: [],

  maxInstances: 1,
  capabilities: [
    {
      platformName: 'iOS',
      'appium:deviceName': process.env.IOS_DEVICE_NAME || 'iPhone 15',
      'appium:platformVersion': process.env.IOS_PLATFORM_VERSION || '17.5',
      'appium:automationName': 'XCUITest',
      'appium:app': path.resolve(__dirname, process.env.IOS_APP_PATH || 'apps/UIKitCatalog.app'),
      'appium:bundleId': process.env.IOS_BUNDLE_ID || 'com.example.apple-samplecode.UIKitCatalog',
      'appium:newCommandTimeout': 240,
      'appium:noReset': false,
      'appium:fullReset': false
    }
  ],

  services: [],

  framework: 'mocha',
  mochaOpts: {
    ui: 'bdd',
    timeout: 120000,
    retries: Number(process.env.MOCHA_RETRIES) || 0
  },

  reporters: [
    'spec',
    [TestRailReporter, { logLevel: 'info' }],
    [CqmReporter, { logLevel: 'info' }]
  ],

  before() {
    global.appium = require('./src/utilities/appium/userSimulations.cjs');
    global.platform = 'ios';
  },

  async afterTest(test, _ctx, result) {
    if (!result.passed) {
      await afterTestScreenshot(test);
    }

    // Reset app state between tests so each test starts from the launch screen.
    // On iOS, terminate + activate is sufficient — XCUITest re-presents the
    // root view controller, and there is no per-activity concept like Android.
    const bundleId = process.env.IOS_BUNDLE_ID || 'com.example.apple-samplecode.UIKitCatalog';
    try {
      await driver.terminateApp(bundleId);
      await driver.activateApp(bundleId);
    } catch {
      /* best-effort */
    }
  }
};
