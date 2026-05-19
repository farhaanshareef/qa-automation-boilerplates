'use strict';

// WebdriverIO + Mocha adapter — converts the event payload emitted by
// onTestPass/Fail/Skip/Retry into the canonical TestRecord.

function fromWdioTest(event, status) {
  const start = event._start || event.start || Date.now() - (event.duration || 0);
  const end = event._end || event.end || Date.now();
  const startedAt = new Date(start);
  const endedAt = new Date(end);
  const errorObj = event.error || (Array.isArray(event.errors) && event.errors[0]) || null;
  const errorMessage = errorObj
    ? errorObj.stack || errorObj.message || String(errorObj)
    : '';
  const parents = Array.isArray(event.parent)
    ? event.parent.filter(Boolean).join(' > ')
    : event.parent || '';
  const fullTitle = parents ? `${parents} > ${event.title}` : event.title;
  return {
    title: event.title || '',
    titlePath: [],
    fullTitle,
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
