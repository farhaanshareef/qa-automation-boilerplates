'use strict';

// Screenshot helper. Used by `afterTest` in wdio.*.conf.cjs to drop a PNG into
// test-screenshots/ whenever a test fails.

const fs = require('node:fs');
const path = require('node:path');
const log = require('./logger.cjs');

const SCREENSHOT_DIR = path.resolve(__dirname, '..', '..', 'test-screenshots');

function safeFilename(s) {
  return s.replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 120);
}

async function captureScreenshot(label) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(SCREENSHOT_DIR, `${ts}__${safeFilename(label)}.png`);
  const png = await driver.takeScreenshot();
  fs.writeFileSync(file, png, 'base64');
  log.info(`Screenshot saved: ${file}`);
  return file;
}

async function afterTestScreenshot(test) {
  const title = `${test.parent || 'suite'}__${test.title || 'test'}__FAILED`;
  try {
    await captureScreenshot(title);
  } catch (err) {
    log.warn(`Could not capture screenshot for "${test.title}": ${err.message}`);
  }
}

module.exports = { captureScreenshot, afterTestScreenshot, SCREENSHOT_DIR };
