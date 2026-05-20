'use strict';

// Centralised .env loader for the hybrid layer.
//
// Layered resolution (first existing file wins per key — later files do NOT
// override earlier values, mirroring the contract every sub-framework used
// before the hybrid refactor):
//
//   1. <frameworkRoot>/.env.local        (per-machine overrides, gitignored)
//   2. <frameworkRoot>/.env              (per-framework values)
//   3. <workspaceRoot>/.env.local        (per-machine shared overrides)
//   4. <workspaceRoot>/.env              (shared root values — TestRail / CQM creds)
//
// `loadForFramework(framework)` is what the reporters + CLIs call. Plain
// `load()` (no arg) only loads the root files — used by CLIs that operate
// across all frameworks before knowing which one is in scope.

const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');
const { workspaceRoot } = require('../frameworks.cjs');

const loadedKey = new Set();

// When the hybrid orchestrator (or the shell) sets these before loadForFramework,
// keep them — otherwise framework .env would turn TestRail/CQM off mid-run.
const PRESERVE_IF_ALREADY_SET = new Set([
  'TESTRAIL_INTEGRATION',
  'CQM_INTEGRATION',
  'TESTRAIL_CUSTOM_QANAME',
  'TESTRAIL_CUSTOM_EXECUTIONERNAME',
  'MOBILE_TARGET',
  'HEADLESS',
  'TEST_FILTER_FILE',
  'HYBRID_TEST_FILTER_ENABLED',
  'HYBRID_TEST_FILTER_IDS',
  'HYBRID_TEST_FILTER_GREP'
]);

function loadPathOnce(absolutePath) {
  if (!absolutePath) return;
  if (loadedKey.has(absolutePath)) return;
  if (!fs.existsSync(absolutePath)) {
    loadedKey.add(absolutePath);
    return;
  }
  dotenv.config({ path: absolutePath, override: false, quiet: true });
  loadedKey.add(absolutePath);
}

function load() {
  const root = workspaceRoot();
  loadPathOnce(path.resolve(root, '.env.local'));
  loadPathOnce(path.resolve(root, '.env'));
}

function loadFrameworkEnv(frameworkRoot) {
  // override: true so switching frameworks in one Node process (hybrid
  // orchestrator) does not keep the previous framework's TESTRAIL_PROJECT_ID,
  // COMPONENT_KEY, etc.
  const local = path.resolve(frameworkRoot, '.env.local');
  const envFile = path.resolve(frameworkRoot, '.env');
  if (fs.existsSync(local)) {
    dotenv.config({ path: local, override: true, quiet: true });
  }
  if (fs.existsSync(envFile)) {
    dotenv.config({ path: envFile, override: true, quiet: true });
  }
}

function loadForFramework(framework) {
  if (!framework) {
    load();
    return;
  }
  const preserved = {};
  for (const key of PRESERVE_IF_ALREADY_SET) {
    if (process.env[key] !== undefined && process.env[key] !== '') {
      preserved[key] = process.env[key];
    }
  }

  const root = workspaceRoot();
  const frameworkRoot = framework.rootAbs || path.resolve(root, framework.root);

  loadFrameworkEnv(frameworkRoot);
  // Workspace files only fill keys not set by the framework .env above.
  loadPathOnce(path.resolve(root, '.env.local'));
  loadPathOnce(path.resolve(root, '.env'));

  for (const [key, value] of Object.entries(preserved)) {
    process.env[key] = value;
  }
}

function trimmed(name) {
  const value = process.env[name];
  return typeof value === 'string' ? value.trim() : '';
}

function firstOf(...names) {
  for (const name of names) {
    const value = trimmed(name);
    if (value) return value;
  }
  return '';
}

function asBool(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  const normalised = String(value).trim().toLowerCase();
  return normalised === '1' || normalised === 'true' || normalised === 'yes';
}

function optionalNaturalNumber(envKey) {
  const raw = trimmed(envKey);
  if (!raw) return undefined;
  if (!/^\d+$/.test(raw)) {
    throw new Error(
      `${envKey} must be a non-negative integer (digits only). Got: ${JSON.stringify(raw)}`
    );
  }
  return parseInt(raw, 10);
}

module.exports = {
  load,
  loadForFramework,
  trimmed,
  firstOf,
  asBool,
  optionalNaturalNumber,
  WORKSPACE_ROOT: workspaceRoot()
};
