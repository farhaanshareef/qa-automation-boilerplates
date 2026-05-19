'use strict';

// Mobile target detector. Returns which WDIO config(s) to run.
//
// Resolution order:
//   1. MOBILE_TARGET env var (android|ios|both|auto). Default: auto.
//   2. `auto` checks tool availability:
//       - Android: `adb devices` lists a connected device/emulator
//       - iOS:    macOS only AND `xcrun simctl list devices booted` lists a booted simulator
//   3. If neither auto-detects, defaults to android (matches current
//      Mobile-Automation default behaviour).

const { spawnSync } = require('node:child_process');

function resolveTarget(explicit) {
  const requested = String(explicit || process.env.MOBILE_TARGET || 'auto').toLowerCase().trim();
  if (requested === 'android' || requested === 'ios' || requested === 'both') return requested;
  return detectAuto();
}

function detectAuto() {
  const androidReady = isAndroidReady();
  const iosReady = isIosReady();
  if (androidReady && iosReady) return 'both';
  if (iosReady) return 'ios';
  if (androidReady) return 'android';
  return 'android';
}

function isAndroidReady() {
  try {
    const result = spawnSync('adb', ['devices'], {
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
      shell: process.platform === 'win32'
    });
    if (result.status !== 0 || !result.stdout) return false;
    const lines = result.stdout.toString().split(/\r?\n/).slice(1);
    return lines.some((line) => /\t(device|emulator)\b/.test(line));
  } catch {
    return false;
  }
}

function isIosReady() {
  if (process.platform !== 'darwin') return false;
  try {
    const result = spawnSync('xcrun', ['simctl', 'list', 'devices', 'booted'], {
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000
    });
    if (result.status !== 0 || !result.stdout) return false;
    return /\(Booted\)/.test(result.stdout.toString());
  } catch {
    return false;
  }
}

function targetsForRun(target) {
  if (target === 'both') return ['android', 'ios'];
  return [target];
}

module.exports = { resolveTarget, targetsForRun, isAndroidReady, isIosReady };
