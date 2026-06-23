import reportPaths from './reportPaths.cjs';

export const LAYER_ROOT = reportPaths.LAYER_ROOT;
export const REPORTS_ROOT = reportPaths.REPORTS_ROOT;
export const ensureReportRoot = reportPaths.ensureReportRoot;
export const todaySegment = reportPaths.todaySegment;
export const datedReportDir = reportPaths.datedReportDir;
export const junitReportPath = reportPaths.junitReportPath;
export const htmlReportPath = reportPaths.htmlReportPath;
export const htmlReportDir = reportPaths.htmlReportDir;
export const evidenceDir = reportPaths.evidenceDir;
export const coverageReportDir = reportPaths.coverageReportDir;
export const sonarSummaryPath = reportPaths.sonarSummaryPath;
export const lastRunPath = reportPaths.lastRunPath;

/** Vitest junit output path */
export function defaultJunitReportPath() {
  return reportPaths.junitReportPath();
}

/** HTML evidence report path */
export function defaultHtmlReportPath() {
  return reportPaths.htmlReportPath();
}
