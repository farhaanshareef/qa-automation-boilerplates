'use strict';

// User simulation helpers. ALL element interactions in tests should go through
// this module (never `$('selector').click()` directly) so we get consistent
// waits, logging, and error messages. New helpers added here become available
// to every test via `global.appium` (set in wdio.*.conf.cjs).

const log = require('../logger.cjs');
const crypto = require('node:crypto');

const DEFAULT_WAIT_MS = 15000;

async function locate(selector, opts = {}) {
  const timeout = opts.timeout || DEFAULT_WAIT_MS;
  const el = await $(selector);
  await el.waitForExist({ timeout, timeoutMsg: `Timed out waiting for ${selector}` });
  return el;
}

// NOTE: WebdriverIO's `waitForClickable` is a *browser-only* command — it
// queries the W3C Element Click Intercepted state, which has no native-app
// counterpart. For Appium native sessions we wait for the element to be
// displayed AND enabled, which is the closest functional equivalent.
async function locateClickable(selector, opts = {}) {
  const timeout = opts.timeout || DEFAULT_WAIT_MS;
  log.info(`${Math.round(timeout / 1000)}s - Waiting for element using - ${selector}`);
  const el = await $(selector);
  await el.waitForDisplayed({ timeout, timeoutMsg: `Timed out waiting for displayed ${selector}` });
  await el.waitForEnabled({ timeout, timeoutMsg: `Timed out waiting for enabled ${selector}` });
  return el;
}

async function locateVisible(selector, opts = {}) {
  const timeout = opts.timeout || DEFAULT_WAIT_MS;
  log.info(`${Math.round(timeout / 1000)}s - Waiting for element using - ${selector}`);
  const el = await $(selector);
  await el.waitForDisplayed({ timeout, timeoutMsg: `Timed out waiting for visible ${selector}` });
  return el;
}

module.exports = {
  // ---- core actions -------------------------------------------------------

  async click(selector) {
    log.info(`Trying to click element with locator - ${selector}`);
    const el = await locateClickable(selector);
    await el.click();
  },

  async sendKeys(selector, text) {
    log.info(`Trying to send keys  - ${text}`);
    log.info(`To locator - ${selector}`);
    const el = await locateClickable(selector);
    await el.setValue(text);
  },

  async clear(selector) {
    log.info(`Trying to clear element contents from element with locator - ${selector}`);
    const el = await locateClickable(selector);
    await el.clearValue();
  },

  async getText(selector) {
    log.info(`Trying to get text from element with locator - ${selector}`);
    const el = await locateVisible(selector);
    return el.getText();
  },

  async getAttribute(selector, attribute) {
    log.info(`Trying to read attribute "${attribute}" from element with locator - ${selector}`);
    const el = await locateVisible(selector);
    return el.getAttribute(attribute);
  },

  async isDisplayed(selector, opts = {}) {
    log.info(`Trying to check if element is displayed with locator - ${selector}`);
    const timeout = opts.timeout || DEFAULT_WAIT_MS;
    try {
      const el = await $(selector);
      await el.waitForDisplayed({ timeout });
      log.info('Element found');
      return true;
    } catch {
      log.warn(`Element NOT displayed within ${Math.round(timeout / 1000)}s: ${selector}`);
      return false;
    }
  },

  async isEnabled(selector) {
    const el = await locate(selector);
    return el.isEnabled();
  },

  // ---- waits --------------------------------------------------------------

  waitUntilClickable: locateClickable,
  waitUntilVisible: locateVisible,

  async waitUntilGone(selector, opts = {}) {
    const timeout = opts.timeout || DEFAULT_WAIT_MS;
    log.info(`${Math.round(timeout / 1000)}s - Waiting for element to disappear - ${selector}`);
    const el = await $(selector);
    await el.waitForDisplayed({ timeout, reverse: true, timeoutMsg: `${selector} did not disappear` });
  },

  // ---- gestures -----------------------------------------------------------

  async swipe(direction = 'up', percent = 0.6) {
    const { width, height } = await driver.getWindowRect();
    const startX = Math.floor(width / 2);
    const startY = Math.floor(height * 0.7);
    const endY = Math.floor(height * (0.7 - percent));
    const swipeDeltas = {
      up: { x1: startX, y1: startY, x2: startX, y2: endY },
      down: { x1: startX, y1: endY, x2: startX, y2: startY },
      left: { x1: Math.floor(width * 0.8), y1: startY, x2: Math.floor(width * 0.2), y2: startY },
      right: { x1: Math.floor(width * 0.2), y1: startY, x2: Math.floor(width * 0.8), y2: startY }
    };
    const d = swipeDeltas[direction];
    if (!d) throw new Error(`Unknown swipe direction: ${direction}`);
    log.info(`Swiping ${direction} by ${Math.round(percent * 100)}%`);
    await driver.performActions([
      {
        type: 'pointer',
        id: 'finger1',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x: d.x1, y: d.y1 },
          { type: 'pointerDown', button: 0 },
          { type: 'pause', duration: 100 },
          { type: 'pointerMove', duration: 600, x: d.x2, y: d.y2 },
          { type: 'pointerUp', button: 0 }
        ]
      }
    ]);
    await driver.releaseActions();
  },

  async hideKeyboard() {
    try {
      const isShown = await driver.isKeyboardShown();
      if (isShown) await driver.hideKeyboard();
    } catch {
      /* hideKeyboard not supported on every platform/version */
    }
  },

  // ---- app lifecycle (mirrors Java AppiumDriverFactory teardown helpers) --

  async terminateApp(appIdOrPackage) {
    if (!appIdOrPackage) return;
    try {
      await driver.terminateApp(appIdOrPackage);
    } catch {
      /* idempotent */
    }
  },

  async activateApp(appIdOrPackage) {
    if (!appIdOrPackage) return;
    await driver.activateApp(appIdOrPackage);
  },

  async resetApp(appIdOrPackage) {
    await this.terminateApp(appIdOrPackage);
    await this.activateApp(appIdOrPackage);
  },

  // ---- misc ---------------------------------------------------------------

  generateUniqueString(length = 32) {
    return crypto.randomBytes(Math.ceil(length / 2)).toString('hex').slice(0, length);
  }
};
