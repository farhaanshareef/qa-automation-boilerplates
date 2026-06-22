'use strict';

// Vitest 4.x adapter — extracts TestRecord[] from the testModules list passed
// to onTestRunEnd(). Vitest reporters running in the default worker pool
// don't always receive per-test events on the main reporter instance, so we
// derive records from testModules whenever they're present.

const { classifyState } = require('../records.cjs');
const { lookupEvidence } = require('./evidenceLookup.cjs');

let runnerUtils;
function loadRunnerUtils() {
  if (runnerUtils !== undefined) return runnerUtils;
  try {
    runnerUtils = require('@vitest/runner/utils');
  } catch {
    runnerUtils = null;
  }
  return runnerUtils;
}

function isTestModuleList(value) {
  if (!Array.isArray(value) || value.length === 0) return false;
  const first = value[0];
  if (!first || typeof first !== 'object') return false;
  if (first.task && Array.isArray(first.task.tasks)) return true;
  return first.type === 'module' && typeof first.moduleId === 'string';
}

function pickTestModulesArg(args) {
  for (const arg of args) {
    if (isTestModuleList(arg)) return arg;
  }
  return [];
}

function statusFromVitestTask(task) {
  if (!task) return 'failed';
  const state = task.result && task.result.state;
  if (task.mode === 'skip' || task.mode === 'todo' || state === 'skip' || state === 'skipped') {
    const hookFailure =
      Boolean(task.result?.errors?.length) ||
      /hook|beforeAll|afterAll|setup/i.test(String(task.result?.note ?? ''));
    if (hookFailure) {
      return 'failed';
    }
    return 'skipped';
  }
  if (task.mode === 'only') return 'skipped';
  return classifyState(state);
}

function readHttpEvidence(fullTitle) {
  const store = globalThis.__MINGLEAT_HTTP_EVIDENCE_STORE__;
  const value = lookupEvidence(store, fullTitle);
  return Array.isArray(value) ? value : [];
}

function readAssertionEvidence(fullTitle) {
  const store = globalThis.__MINGLEAT_ASSERTION_EVIDENCE_STORE__;
  const value = lookupEvidence(store, fullTitle);
  return Array.isArray(value) ? value : [];
}

function firstErrorMessage(result) {
  const error = result && result.errors && result.errors[0];
  if (!error) return '';
  if (typeof error === 'string') return error;
  return error.message || error.stack || String(error);
}

function safeCall(fn) {
  try {
    return fn();
  } catch {
    return undefined;
  }
}

function readResult(testCase) {
  if (!testCase) return undefined;
  if (typeof testCase.result === 'function') return safeCall(() => testCase.result());
  return testCase.result;
}

function readDiagnostic(testCase) {
  if (!testCase) return undefined;
  if (typeof testCase.diagnostic === 'function') return safeCall(() => testCase.diagnostic());
  return testCase.diagnostic;
}

function buildTitlePath(testCase) {
  const parts = [];
  let cursor = testCase;
  let guard = 0;
  while (cursor && guard < 50) {
    const name = cursor.name || cursor.title;
    if (name) parts.unshift(name);
    cursor = cursor.parent;
    guard += 1;
  }
  if (testCase && testCase.module && testCase.module.moduleId) {
    parts.unshift(testCase.module.moduleId);
  }
  return parts.filter(Boolean);
}

function toRecordFromTestCase(testCase) {
  const result = readResult(testCase);
  const diagnostic = readDiagnostic(testCase);
  const status = classifyState((result && result.state) || (testCase && testCase.mode));
  const duration = Number((diagnostic && diagnostic.duration) || (result && result.duration) || 0) || 0;
  const startedAt = new Date();
  const endedAt = new Date(startedAt.getTime() + duration);
  const titlePath = buildTitlePath(testCase);
  const fullTitle = titlePath.slice(testCase && testCase.module && testCase.module.moduleId ? 1 : 0).join(' > ');
  const resolvedTitle = fullTitle || titlePath.join(' > ');
  return {
    title: (testCase && testCase.name) || '',
    titlePath,
    fullTitle: resolvedTitle,
    status,
    duration,
    durationMs: duration,
    startedAt,
    endedAt,
    errorMessage: firstErrorMessage(result),
    filePath: (testCase && testCase.module && testCase.module.moduleId) || '',
    httpExchanges: readHttpEvidence(resolvedTitle),
    assertionChecks: readAssertionEvidence(resolvedTitle),
  };
}

function collectFromReportedTestCase(testCase, filePath) {
  const task = testCase && testCase.task;
  if (!task || task.type !== 'test') return null;

  const utils = loadRunnerUtils();
  const fullTitle =
    typeof testCase.fullName === 'string' && testCase.fullName
      ? testCase.fullName
      : utils && utils.getFullName
        ? utils.getFullName(task)
        : task.name || '';
  const status = statusFromVitestTask(task);
  const duration = Number(task.result && task.result.duration) || 0;
  const startedAt = new Date();
  const endedAt = new Date(startedAt.getTime() + duration);
  return {
    title: task.name || '',
    titlePath: [],
    fullTitle,
    status,
    duration,
    durationMs: duration,
    startedAt,
    endedAt,
    errorMessage: firstErrorMessage(task.result),
    filePath: filePath || '',
    httpExchanges: readHttpEvidence(fullTitle),
    assertionChecks: readAssertionEvidence(fullTitle),
  };
}

function collectFromReportedModuleChildren(testModule) {
  const records = [];
  const filePath =
    (testModule && testModule.moduleId) ||
    (testModule && testModule.task && testModule.task.filepath) ||
    (testModule && testModule.task && testModule.task.name) ||
    '';

  const children = testModule && testModule.children;
  if (!children) return records;

  const iterable = typeof children.allTests === 'function' ? children.allTests() : children;
  for (const testCase of iterable) {
    const row = collectFromReportedTestCase(testCase, filePath);
    if (row) records.push(row);
  }
  return records;
}

function collectFromTestModules(testModules = []) {
  const records = [];
  const utils = loadRunnerUtils();
  for (const testModule of testModules) {
    const file = testModule && testModule.task;
    if (file && Array.isArray(file.tasks) && utils && utils.getTasks) {
      const tasks = utils.getTasks(file.tasks);
      for (const task of tasks) {
        if (task.type !== 'test') continue;
        const fullTitle = utils.getFullName(task);
        const status = statusFromVitestTask(task);
        const duration = Number(task.result && task.result.duration) || 0;
        const startedAt = new Date();
        const endedAt = new Date(startedAt.getTime() + duration);
        records.push({
          title: task.name || '',
          titlePath: [],
          fullTitle,
          status,
          duration,
          durationMs: duration,
          startedAt,
          endedAt,
          errorMessage: firstErrorMessage(task.result),
          filePath: file.filepath || file.name || '',
          httpExchanges: readHttpEvidence(fullTitle),
          assertionChecks: readAssertionEvidence(fullTitle),
        });
      }
      continue;
    }
    records.push(...collectFromReportedModuleChildren(testModule));
  }
  return records;
}

module.exports = {
  isTestModuleList,
  pickTestModulesArg,
  statusFromVitestTask,
  toRecordFromTestCase,
  collectFromTestModules,
};
