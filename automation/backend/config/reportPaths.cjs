const { mkdirSync } = require('node:fs');
const { resolve } = require('node:path');

const LAYER_ROOT = resolve(__dirname, '..');
const REPORTS_ROOT = resolve(LAYER_ROOT, 'report');

function ensureReportRoot() {
  mkdirSync(REPORTS_ROOT, { recursive: true });
  return REPORTS_ROOT;
}

function todaySegment(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

/** Dated report folder: automation/backend/report/YYYY-MM-DD/ */
function datedReportDir(date = new Date()) {
  const dir = resolve(REPORTS_ROOT, todaySegment(date));
  mkdirSync(dir, { recursive: true });
  return dir;
}

function junitReportPath() {
  return resolve(REPORTS_ROOT, 'backend-junit.xml');
}

function htmlReportPath() {
  return resolve(REPORTS_ROOT, 'backend-report.html');
}

function htmlReportDir() {
  const dir = resolve(REPORTS_ROOT, 'backend-html');
  mkdirSync(dir, { recursive: true });
  return dir;
}

function evidenceDir() {
  const dir = resolve(REPORTS_ROOT, 'backend-evidence');
  mkdirSync(dir, { recursive: true });
  return dir;
}

function coverageReportDir() {
  const dir = resolve(REPORTS_ROOT, 'coverage');
  mkdirSync(dir, { recursive: true });
  return dir;
}

function sonarSummaryPath() {
  return resolve(REPORTS_ROOT, 'sonar-summary.md');
}

function lastRunPath() {
  return resolve(REPORTS_ROOT, 'last_run.json');
}

module.exports = {
  LAYER_ROOT,
  REPORTS_ROOT,
  ensureReportRoot,
  todaySegment,
  datedReportDir,
  junitReportPath,
  htmlReportPath,
  htmlReportDir,
  evidenceDir,
  coverageReportDir,
  sonarSummaryPath,
  lastRunPath
};
