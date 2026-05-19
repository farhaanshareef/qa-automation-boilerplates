'use strict';

// Validates the TestCaseDoc shape produced by mdParser. We do NOT require
// every field — the rules below are the intersection of what the importer
// actually needs to build a /add_case or /update_case payload.

function validateAll(testCases) {
  if (!Array.isArray(testCases) || testCases.length === 0) {
    throw new Error('No test cases found in markdown file.');
  }
  for (const tc of testCases) validate(tc);
}

function validate(testCase) {
  const missing = [];
  for (const field of ['caseId', 'title', 'section']) {
    const value = testCase[field];
    if (Array.isArray(value) ? value.length === 0 : !value) missing.push(field);
  }
  if (missing.length > 0) {
    throw new Error(
      `Invalid test case ${testCase.caseId || '(unknown)'}: missing ${missing.join(', ')}`
    );
  }
}

module.exports = { validate, validateAll };
