'use strict';

// WebdriverIO config for the Android Appium suite.
// Run with: `npm run android` (or via the hybrid orchestrator at workspace root)

require('../integration/env/envLoader.cjs').loadForFramework(require('../integration/frameworks.cjs').byId('mobile'));
const path = require('node:path');
const TestRailReporter = require('../integration/reporters/wdio/testrailReporter.cjs')('mobile');
const CqmReporter = require('../integration/reporters/wdio/cqmReporter.cjs')('mobile');
const { afterTestScreenshot } = require('./src/utilities/screenshot.cjs');

const APPIUM_HOST = process.env.APPIUM_HOST || '127.0.0.1';
const APPIUM_PORT = Number(process.env.APPIUM_PORT) || 4723;

// Activity names beginning with '.' are *relative*: Android resolves them
// against `appPackage`. So '.MainActivity' under package 'com.appiumpro.the_app'
// becomes 'com.appiumpro.the_app.MainActivity'. But '.com.appiumpro.the_app.MainActivity'
// becomes 'com.appiumpro.the_app.com.appiumpro.the_app.MainActivity', which obviously
// does not exist. This helper makes the value robust to that mistake.
function normaliseActivity(activity, pkg) {
  if (!activity) return activity;
  const trimmed = activity.trim();
  if (trimmed.startsWith(`.${pkg}.`)) return trimmed.slice(1);
  return trimmed;
}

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

  specs: ['./tests/android/**/*.test.cjs'],
  exclude: [],

  maxInstances: 1,
  capabilities: [
    {
      platformName: 'Android',
      'appium:deviceName': process.env.ANDROID_DEVICE_NAME || 'emulator-5554',
      'appium:platformVersion': process.env.ANDROID_PLATFORM_VERSION || '14',
      'appium:automationName': 'UiAutomator2',
      'appium:app': path.resolve(__dirname, process.env.ANDROID_APP_PATH || 'apps/TheApp.apk'),
      'appium:appPackage': process.env.ANDROID_APP_PACKAGE || 'com.appiumpro.the_app',
      'appium:appActivity': normaliseActivity(
        process.env.ANDROID_APP_ACTIVITY || 'com.appiumpro.the_app.MainActivity',
        process.env.ANDROID_APP_PACKAGE || 'com.appiumpro.the_app'
      ),
      'appium:appWaitActivity': '*',
      'appium:autoGrantPermissions': true,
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
    retries: Number(process.env.MOCHA_RETRIES) || 0,
    ...(process.env.HYBRID_TEST_FILTER_GREP
      ? { grep: new RegExp(process.env.HYBRID_TEST_FILTER_GREP) }
      : {})
  },

  reporters: [
    'spec',
    [TestRailReporter, { logLevel: 'info' }],
    [CqmReporter, { logLevel: 'info' }]
  ],

  before() {
    global.appium = require('./src/utilities/appium/userSimulations.cjs');
    global.platform = 'android';
  },

  async afterTest(test, _ctx, result) {
    if (!result.passed) {
      await afterTestScreenshot(test);
    }

    const pkg = process.env.ANDROID_APP_PACKAGE || 'com.appiumpro.the_app';
    const activity = normaliseActivity(
      process.env.ANDROID_APP_ACTIVITY || 'com.appiumpro.the_app.MainActivity',
      pkg
    );
    try {
      await driver.terminateApp(pkg);
      await driver.execute('mobile: startActivity', {
        component: `${pkg}/${activity}`
      });
    } catch (err) {
      try {
        await driver.activateApp(pkg);
      } catch {
        /* best-effort */
      }
    }
  }
};
