'use strict';

// Playwright Reporter adapter — converts (test, result) pairs from
// onTestEnd() into a canonical TestRecord. Used by OrangeHRM-Automation.

const { classifyState } = require('../records.cjs');

function statusOf(result) {
  const raw = String(result && result.status || '').toLowerCase();
  if (raw === 'passed') return 'passed';
  if (raw === 'failed' || raw === 'timedout') return 'failed';
  if (raw === 'skipped' || raw === 'interrupted') return 'skipped';
  return classifyState(raw);
}

function collectSteps(steps = []) {
  const list = [];
  for (const step of steps) {
    if (step.category === 'test.step') list.push(step);
    list.push(...collectSteps(step.steps || []));
  }
  return list;
}

function findFailedStep(steps = []) {
  for (const step of steps) {
    if (step.category === 'test.step' && step.error) return step;
    const nested = findFailedStep(step.steps || []);
    if (nested) return nested;
  }
  return null;
}

function buildStepLog(steps) {
  if (!steps.length) {
    return 'Steps:\nNo named Playwright steps were captured for this test.';
  }
  const lines = ['Steps:'];
  steps.forEach((step, index) => {
    const status = step.error ? 'FAILED' : 'PASSED';
    lines.push(`Step ${index + 1}: ${status} - ${step.title}`);
    if (step.error && step.error.message) lines.push(`Failure: ${step.error.message}`);
  });
  return lines.join('\n');
}

function buildAttachmentsLog(attachments = []) {
  const withPath = attachments.filter((a) => a && a.path);
  if (withPath.length === 0) return '';
  return ['Failure Artifacts:', ...withPath.map((a) => `${a.name}: ${a.path}`)].join('\n');
}

function fromPlaywrightTest(test, result) {
  const startedAt = result && result.startTime ? new Date(result.startTime) : new Date();
  const duration = Number(result && result.duration) || 0;
  const endedAt = new Date(startedAt.getTime() + duration);
  const titlePath = typeof test.titlePath === 'function' ? test.titlePath() : [];
  const fullTitle = titlePath.length ? titlePath.join(' > ') : test.title || '';
  const steps = collectSteps((result && result.steps) || []);
  const failedStep = findFailedStep((result && result.steps) || []);
  return {
    title: test.title || '',
    titlePath,
    fullTitle,
    status: statusOf(result),
    duration,
    durationMs: duration,
    startedAt,
    endedAt,
    errorMessage: (result && result.errors && result.errors[0] && result.errors[0].message) || '',
    filePath: test.location && test.location.file ? test.location.file : '',
    failedStepTitle: failedStep ? failedStep.title : '',
    stepLog: buildStepLog(steps),
    attachmentsLog: buildAttachmentsLog((result && result.attachments) || [])
  };
}

module.exports = { fromPlaywrightTest };
