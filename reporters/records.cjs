'use strict';

// Canonical TestRecord shape used by every runner adapter + every publish
// helper. Fields are intentionally lowest-common-denominator across Vitest,
// Playwright, and WebdriverIO + Mocha. Keep this surface stable; reporters
// rely on it for the TestRail comment + CQM SQL row construction.

const AUTOMATION_ID_PATTERN = /[A-Z]+-[A-Z]+-\d+/g;

function extractAutomationIds(title, customRegex) {
  if (!title) return [];
  const regex = customRegex || AUTOMATION_ID_PATTERN;
  // Clone-safe: regexes with the global flag carry state across calls.
  const cloned = new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : `${regex.flags}g`);
  const matches = String(title).match(cloned);
  return matches ? Array.from(new Set(matches)) : [];
}

const PASSED_STATES = new Set(['passed', 'pass']);
const FAILED_STATES = new Set(['failed', 'fail', 'timedout', 'broken']);
const SKIPPED_STATES = new Set(['skipped', 'skip', 'pending', 'todo', 'only', 'interrupted']);

function classifyState(state) {
  const v = String(state || '').toLowerCase();
  if (PASSED_STATES.has(v)) return 'passed';
  if (SKIPPED_STATES.has(v)) return 'skipped';
  if (FAILED_STATES.has(v)) return 'failed';
  return 'failed';
}

function emptyRecord() {
  return {
    title: '',
    fullTitle: '',
    titlePath: [],
    status: 'failed',
    duration: 0,
    durationMs: 0,
    startedAt: new Date(),
    endedAt: new Date(),
    errorMessage: '',
    filePath: '',
    failedStepTitle: '',
    stepLog: '',
    attachmentsLog: ''
  };
}

module.exports = {
  AUTOMATION_ID_PATTERN,
  extractAutomationIds,
  classifyState,
  emptyRecord
};
