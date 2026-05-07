'use strict';

// Pixel-level visual diff using `pixelmatch` + `pngjs`.
// Use this in iOS visual-regression tests where we need to compare a captured
// screenshot against a stored baseline (e.g. excluding dynamic regions like a
// time/battery indicator).

const fs = require('node:fs');
const path = require('node:path');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch');
const log = require('./logger.cjs');

const BASELINES_DIR = path.resolve(__dirname, '..', '..', 'tests', 'baselines');
const DIFFS_DIR = path.resolve(__dirname, '..', '..', 'test-screenshots', 'diffs');

function readPng(file) {
  return PNG.sync.read(fs.readFileSync(file));
}

function writePng(file, png) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, PNG.sync.write(png));
}

function blackOutRegions(png, rectangles) {
  for (const r of rectangles || []) {
    for (let y = r.y; y < r.y + r.height; y += 1) {
      for (let x = r.x; x < r.x + r.width; x += 1) {
        const idx = (png.width * y + x) << 2;
        png.data[idx] = 0;
        png.data[idx + 1] = 0;
        png.data[idx + 2] = 0;
        png.data[idx + 3] = 255;
      }
    }
  }
}

async function captureScreenshot(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const png = await driver.takeScreenshot();
  fs.writeFileSync(file, png, 'base64');
  return file;
}

function getBaselinePath(testName) {
  return path.join(BASELINES_DIR, `${testName}.png`);
}

/**
 * Compare a freshly-captured screenshot against the stored baseline,
 * blacking out any `excludedRectangles` first. Throws if the diff exceeds
 * `threshold` (0..1, fraction of mismatched pixels).
 */
async function compareImagesExcludingAreas(testName, excludedRectangles = [], threshold = 0.01) {
  const baselineFile = getBaselinePath(testName);
  if (!fs.existsSync(baselineFile)) {
    throw new Error(`Baseline screenshot missing for "${testName}". Expected at: ${baselineFile}`);
  }
  const tmpFile = path.join(DIFFS_DIR, `${testName}.actual.png`);
  await captureScreenshot(tmpFile);

  const baseline = readPng(baselineFile);
  const actual = readPng(tmpFile);
  if (baseline.width !== actual.width || baseline.height !== actual.height) {
    throw new Error(
      `Image size mismatch for "${testName}": baseline ${baseline.width}x${baseline.height} vs actual ${actual.width}x${actual.height}`
    );
  }

  blackOutRegions(baseline, excludedRectangles);
  blackOutRegions(actual, excludedRectangles);

  const diff = new PNG({ width: baseline.width, height: baseline.height });
  const mismatched = pixelmatch(baseline.data, actual.data, diff.data, baseline.width, baseline.height, {
    threshold: 0.1
  });
  const total = baseline.width * baseline.height;
  const fraction = mismatched / total;

  const diffFile = path.join(DIFFS_DIR, `${testName}.diff.png`);
  writePng(diffFile, diff);

  log.info(`Visual diff for "${testName}": ${mismatched}/${total} pixels = ${(fraction * 100).toFixed(3)}%`);

  if (fraction > threshold) {
    throw new Error(
      `Visual regression for "${testName}": ${(fraction * 100).toFixed(3)}% mismatch ` +
        `(threshold ${(threshold * 100).toFixed(3)}%). See ${diffFile}`
    );
  }
}

module.exports = {
  compareImagesExcludingAreas,
  captureScreenshot,
  getBaselinePath,
  BASELINES_DIR,
  DIFFS_DIR
};
