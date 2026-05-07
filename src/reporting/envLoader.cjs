'use strict';

// Centralised environment loader for the reporting layer + standalone CLIs.
// Loads `.env` from the project root and any sibling `.env.local`, with the
// same precedence rules used in BE-Automation/api-js: first existing file wins
// per key (later files do NOT override earlier ones).

const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

const ENV_SEARCH_PATHS = [
  path.resolve(PROJECT_ROOT, '.env'),
  path.resolve(PROJECT_ROOT, '.env.local')
];

for (const envPath of ENV_SEARCH_PATHS) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

function trimmed(name) {
  const value = process.env[name];
  return typeof value === 'string' ? value.trim() : '';
}

function firstOf(...names) {
  for (const n of names) {
    const v = trimmed(n);
    if (v) return v;
  }
  return '';
}

function asBool(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = String(value).trim().toLowerCase();
  return n === '1' || n === 'true' || n === 'yes';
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

module.exports = { trimmed, firstOf, asBool, optionalNaturalNumber, PROJECT_ROOT };
