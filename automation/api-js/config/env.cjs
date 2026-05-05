// Centralised environment loader for the api-js layer's reporters / scripts (CommonJS).
// The Vitest test runtime uses src/settings.js for the same purpose.
// Both load .env from the same search order so dev and CI behave identically.

const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');

const LAYER_ROOT = path.resolve(__dirname, '..');

// .env search order (first existing file wins for each key, but later files do
// NOT override earlier ones — same contract as src/settings.js).
const ENV_SEARCH_PATHS = [
  path.resolve(LAYER_ROOT, '.env'),
  path.resolve(LAYER_ROOT, '.env.local'),
  path.resolve(LAYER_ROOT, '..', 'shared', 'config', '.env'),
  path.resolve(LAYER_ROOT, '..', '..', '.env')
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

function asBool(value, fallback = false) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  const normalised = String(value).trim().toLowerCase();
  return normalised === '1' || normalised === 'true' || normalised === 'yes';
}

/**
 * TestRail `custom_qaname` in this org is a dropdown stored as a natural number in the API.
 * Only digits are accepted; the JSON body must send a number, not a string.
 */
function optionalNaturalNumber(envKey) {
  const raw = trimmed(envKey);
  if (!raw) {
    return undefined;
  }
  if (!/^\d+$/.test(raw)) {
    throw new Error(
      `${envKey} must be a non-negative integer (digits only, no spaces or labels). ` +
        `This is the TestRail dropdown option id for the QA name field, not a case id. Got: ${JSON.stringify(raw)}`
    );
  }
  return parseInt(raw, 10);
}

const env = {
  reqres: {
    baseUrl: trimmed('REQRES_BASE_URL'),
    apiKey: trimmed('REQRES_API_KEY')
  },
  testRail: {
    enabled: asBool(process.env.TESTRAIL_INTEGRATION),
    url: trimmed('TESTRAIL_URL'),
    username: trimmed('TESTRAIL_USERNAME'),
    password: trimmed('TESTRAIL_PASSWORD'),
    projectId: trimmed('TESTRAIL_PROJECT_ID'),
    projectName: trimmed('TESTRAIL_PROJECT_NAME') || 'Reqres API Automation',
    runName: trimmed('TESTRAIL_RUN_NAME') || 'Reqres Vitest Automated Run',
    environment: trimmed('TESTRAIL_ENVIRONMENT') || 'local',
    testCasesFile: trimmed('TESTRAIL_TESTCASES_FILE') || 'testcases.md',
    customQanameId: optionalNaturalNumber('TESTRAIL_CUSTOM_QANAME'),
    templateId: optionalNaturalNumber('TESTRAIL_TEMPLATE_ID'),
    customExecutionernameId: optionalNaturalNumber('TESTRAIL_CUSTOM_EXECUTIONERNAME')
  },
  cqm: {
    enabled: asBool(process.env.CQM_INTEGRATION)
  }
};

// Also export helpers so reporters can read live `process.env` values at publish
// time (the `env` object above is a snapshot from first `require()` of this
// module — fine for scripts, but Vitest reporters must not rely on stale flags).
module.exports = { env, trimmed, asBool, optionalNaturalNumber };
