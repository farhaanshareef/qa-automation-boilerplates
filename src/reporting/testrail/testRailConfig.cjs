'use strict';

// TestRail config — env-driven, snapshotted at first import.

const path = require('node:path');
const { trimmed, asBool, optionalNaturalNumber, PROJECT_ROOT } = require('../envLoader.cjs');

const TESTRAIL_DIR = path.resolve(PROJECT_ROOT, 'testrail');
const DEFAULT_MAPPING_FILE = path.join(TESTRAIL_DIR, 'caseMapping.json');
const DEFAULT_RUN_CONTEXT_FILE = path.join(TESTRAIL_DIR, 'runContext.json');

function load() {
  return {
    enabled: asBool(process.env.TESTRAIL_INTEGRATION),
    url: trimmed('TESTRAIL_URL'),
    username: trimmed('TESTRAIL_USERNAME'),
    password: trimmed('TESTRAIL_PASSWORD'),
    projectId: trimmed('TESTRAIL_PROJECT_ID'),
    projectName: trimmed('TESTRAIL_PROJECT_NAME') || 'Mobile Automation',
    runName: trimmed('TESTRAIL_RUN_NAME') || 'Mobile WDIO Automated Run',
    environment: trimmed('TESTRAIL_ENVIRONMENT') || 'local',
    testCasesFile: trimmed('TESTRAIL_TESTCASES_FILE') || 'testrail/testcases.md',
    templateId: optionalNaturalNumber('TESTRAIL_TEMPLATE_ID'),
    customQanameId: optionalNaturalNumber('TESTRAIL_CUSTOM_QANAME'),
    customExecutionernameId: optionalNaturalNumber('TESTRAIL_CUSTOM_EXECUTIONERNAME')
  };
}

function hasRequired(cfg) {
  return Boolean(cfg.url && cfg.username && cfg.password && cfg.projectId);
}

module.exports = {
  load,
  hasRequired,
  DEFAULT_MAPPING_FILE,
  DEFAULT_RUN_CONTEXT_FILE,
  TESTRAIL_DIR
};
