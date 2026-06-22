'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  collectFromTestModules,
  pickTestModulesArg,
  toRecordFromTestCase
} = require('../adapters/fromVitest.cjs');
const { generateVitestHtmlReport } = require('./htmlReportGenerator.cjs');

function redactUrl(url) {
  if (!url) return 'not set';
  try {
    const parsed = new URL(url);
    return `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
  } catch {
    return String(url).split('?')[0];
  }
}

function mergeLastRunJson(reportPath, lastRunKey, payload) {
  const lastRunPath = path.resolve(path.dirname(reportPath), 'last_run.json');
  let existing = {};
  if (fs.existsSync(lastRunPath)) {
    try {
      existing = JSON.parse(fs.readFileSync(lastRunPath, 'utf8'));
    } catch {
      existing = {};
    }
  }
  const merged = {
    ...existing,
    [lastRunKey]: {
      ...(existing[lastRunKey] || {}),
      ...payload,
      updatedAt: new Date().toISOString()
    }
  };
  fs.writeFileSync(lastRunPath, `${JSON.stringify(merged, null, 2)}\n`, 'utf8');
}

function lastRunKeyForFramework(frameworkId) {
  if (frameworkId === 'mingleat-api') return 'backend';
  return 'backend';
}

/**
 * @param {{ outputPath?: string, resolveOutputPath?: () => string, title?: string, framework?: string, junitFileName?: string }} options
 */
function makeVitestHtmlReporter(options) {
  const resolveOutputPath =
    typeof options.resolveOutputPath === 'function'
      ? options.resolveOutputPath
      : () => options.outputPath;
  const title = options.title || 'MinglEat Backend API (Vitest)';
  const framework = options.framework || 'mingleat-api';
  const lastRunKey = lastRunKeyForFramework(framework);
  const defaultJUnitName = options.junitFileName || 'backend-junit.xml';

  return class VitestHtmlReportReporter {
    constructor() {
      this.records = [];
      this.startedAt = Date.now();
    }

    onInit() {
      this.records = [];
      this.startedAt = Date.now();
    }

    onTestCaseResult(testCase) {
      if (!testCase) return;
      this.records.push(toRecordFromTestCase(testCase));
    }

    async onTestRunEnd(...args) {
      const testModules = pickTestModulesArg(args);
      const fromModules = collectFromTestModules(testModules);
      const records = fromModules.length > 0 ? fromModules : this.records;

      const totals = records.reduce(
        (acc, row) => {
          acc.total += 1;
          if (row.status === 'passed') acc.passed += 1;
          else if (row.status === 'failed') acc.failed += 1;
          else acc.skipped += 1;
          return acc;
        },
        { total: 0, passed: 0, failed: 0, skipped: 0 }
      );

      const outputPath = path.resolve(resolveOutputPath());
      const html = generateVitestHtmlReport({
        records,
        meta: {
          title,
          finishedAt: new Date().toISOString(),
          durationMs: Date.now() - this.startedAt,
          command: process.env.npm_lifecycle_event
            ? `npm run ${process.env.npm_lifecycle_event}`
            : 'vitest run',
          apiBaseUrl: redactUrl(process.env.API_BASE_URL)
        }
      });

      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, html, 'utf8');
      process.stderr.write(`[HTML] Report written to ${outputPath}\n`);

      const defaultJUnit = path.resolve(path.dirname(outputPath), defaultJUnitName);
      mergeLastRunJson(outputPath, lastRunKey, {
        framework,
        totals,
        htmlReport: outputPath,
        junitReport: process.env.TESTRAIL_JUNIT_OUT || defaultJUnit
      });
    }
  };
}

module.exports = makeVitestHtmlReporter;
