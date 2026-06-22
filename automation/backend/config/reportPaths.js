import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const LAYER_ROOT = resolve(import.meta.dirname, '..');
const REPORTS_ROOT = resolve(LAYER_ROOT, '..', 'reports');

function todaySegment() {
  return new Date().toISOString().slice(0, 10);
}

/** Dated report folder: automation/reports/YYYY-MM-DD/ */
export function datedReportDir(date = new Date()) {
  const segment = date.toISOString().slice(0, 10);
  const dir = resolve(REPORTS_ROOT, segment);
  mkdirSync(dir, { recursive: true });
  return dir;
}

export function junitReportPath(date = new Date()) {
  return resolve(datedReportDir(date), 'backend-junit.xml');
}

export function defaultJunitReportPath() {
  return resolve(REPORTS_ROOT, 'backend-junit.xml');
}

export function defaultHtmlReportPath() {
  return resolve(REPORTS_ROOT, 'backend-report.html');
}

export function htmlReportDir() {
  const dir = resolve(REPORTS_ROOT, 'backend-html');
  mkdirSync(dir, { recursive: true });
  return dir;
}

export { REPORTS_ROOT, todaySegment };
