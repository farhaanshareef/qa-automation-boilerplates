'use strict';

// TestRail configuration loader. Reads env vars for a given framework — the
// caller passes the framework object resolved from core/frameworks.cjs.
// `.env` loading is the caller's responsibility (envLoader.loadForFramework);
// this module only reads `process.env` so the values are always live and
// reporters can verify config at publish time.

const { trimmed, asBool, optionalNaturalNumber } = require('../env/envLoader.cjs');

function load(framework) {
  if (!framework) {
    throw new Error('testrail/config.load: framework registry entry is required.');
  }

  return {
    framework,
    enabled: asBool(process.env.TESTRAIL_INTEGRATION),
    url: trimmed('TESTRAIL_URL'),
    username: trimmed('TESTRAIL_USERNAME'),
    password: trimmed('TESTRAIL_PASSWORD'),
    projectId: trimmed('TESTRAIL_PROJECT_ID'),
    projectName: trimmed('TESTRAIL_PROJECT_NAME') || `${framework.displayName} Automation`,
    runName: trimmed('TESTRAIL_RUN_NAME') || `${framework.displayName} Automated Run`,
    environment: trimmed('TESTRAIL_ENVIRONMENT') || 'local',
    testCasesFile: trimmed('TESTRAIL_TESTCASES_FILE') || framework.testCasesFile,
    mappingFile: framework.mappingFileAbs,
    runContextFile: framework.runContextFileAbs,
    templateId: optionalNaturalNumber('TESTRAIL_TEMPLATE_ID'),
    customQanameId: optionalNaturalNumber('TESTRAIL_CUSTOM_QANAME'),
    customExecutionernameId: optionalNaturalNumber('TESTRAIL_CUSTOM_EXECUTIONERNAME'),
    suiteId: optionalNaturalNumber('TESTRAIL_SUITE_ID')
  };
}

function hasRequired(cfg) {
  return Boolean(cfg && cfg.url && cfg.username && cfg.password && cfg.projectId);
}

function describeMissing(cfg) {
  const required = ['url', 'username', 'password', 'projectId'];
  return required.filter((k) => !cfg || !cfg[k]);
}

module.exports = { load, hasRequired, describeMissing };
