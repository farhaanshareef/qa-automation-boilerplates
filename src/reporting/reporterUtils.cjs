'use strict';

// Shared helpers used by both the TestRail and CQM reporters.
//
// Each reporter accumulates an in-memory list of `TestRecord` objects across
// the run. Both reporters extract these from WDIO's per-test events
// (`onTestPass`, `onTestFail`, `onTestSkip`, `onTestRetry`).

function epochOf(date) {
  return date instanceof Date ? date.getTime() : Date.now();
}

/**
 * Convert a WebdriverIO test event into a layer-agnostic record.
 * `event` is the value WDIO passes to onTestPass / onTestFail / onTestSkip.
 */
function fromWdioTest(event, status) {
  const start = event._start || event.start || Date.now() - (event.duration || 0);
  const end = event._end || event.end || Date.now();
  const startedAt = new Date(start);
  const endedAt = new Date(end);
  const errorObj = event.error || (Array.isArray(event.errors) && event.errors[0]) || null;
  const errorMessage = errorObj
    ? errorObj.stack || errorObj.message || String(errorObj)
    : '';

  // WDIO suite path can be deeply nested (file > describe > nested describe > it).
  // We want a stable "fullTitle" that mirrors what TestRail/CQM expect.
  const parents = Array.isArray(event.parent)
    ? event.parent.filter(Boolean).join(' > ')
    : event.parent || '';
  const fullTitle = parents ? `${parents} > ${event.title}` : event.title;

  return {
    title: event.title || '',
    fullTitle,
    filePath: event.file || '',
    status,
    startedAt,
    endedAt,
    durationMs: Math.max(0, endedAt.getTime() - startedAt.getTime()),
    errorMessage
  };
}

/**
 * Pull every `TC-XXX-NNN` token out of a test title.
 * Matches the contract used in BE-Automation/api-js exactly.
 */
const AUTOMATION_ID_PATTERN = /[A-Z]+-[A-Z]+-\d+/g;

function extractAutomationIds(title) {
  if (!title) return [];
  const matches = title.match(AUTOMATION_ID_PATTERN);
  return matches ? Array.from(new Set(matches)) : [];
}

module.exports = { fromWdioTest, extractAutomationIds, epochOf };
