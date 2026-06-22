'use strict';

// WebdriverIO + Mocha adapter — converts the event payload emitted by
// onTestPass/Fail/Skip/Retry into the canonical TestRecord.

const { extractAutomationIds } = require('../records.cjs');

function formatParent(parent) {
  if (!parent) return '';
  if (typeof parent === 'string') return parent;
  if (Array.isArray(parent)) {
    return parent
      .map((entry) => {
        if (!entry) return '';
        if (typeof entry === 'string') return entry;
        return entry.title || entry.name || '';
      })
      .filter(Boolean)
      .join(' > ');
  }
  if (typeof parent === 'object') {
    return parent.title || parent.name || '';
  }
  return String(parent);
}

function fromWdioTest(event, status, framework) {
  const start = event._start || event.start || Date.now() - (event.duration || 0);
  const end = event._end || event.end || Date.now();
  const startedAt = new Date(start);
  const endedAt = new Date(end);
  const errorObj = event.error || (Array.isArray(event.errors) && event.errors[0]) || null;
  const errorMessage = errorObj
    ? errorObj.stack || errorObj.message || String(errorObj)
    : '';
  const parents = formatParent(event.parent);
  const fullTitle =
    (typeof event.fullTitle === 'string' && event.fullTitle.trim()) ||
    (parents ? `${parents} > ${event.title}` : event.title) ||
    '';
  const regex = framework && framework.tcIdRegexCompiled;
  const ids = extractAutomationIds(fullTitle, regex);
  return {
    title: event.title || '',
    titlePath: [],
    fullTitle,
    testCaseId: ids[0] || '',
    status,
    duration: Math.max(0, endedAt.getTime() - startedAt.getTime()),
    durationMs: Math.max(0, endedAt.getTime() - startedAt.getTime()),
    startedAt,
    endedAt,
    errorMessage,
    filePath: event.file || ''
  };
}

module.exports = { fromWdioTest };
