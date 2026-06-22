'use strict';

// Vitest 4.x CQM reporter. Same wrapper pattern as the TestRail reporter.

const { byId } = require('../../frameworks.cjs');
const { loadForFramework } = require('../../env/envLoader.cjs');
const { publishOne, cqmEnabled } = require('../../cqm/publishRecords.cjs');
const {
  pickTestModulesArg,
  collectFromTestModules,
  toRecordFromTestCase
} = require('../adapters/fromVitest.cjs');

function makeVitestCqmReporter(frameworkId) {
  const framework = byId(frameworkId);
  if (!framework) throw new Error(`Vitest CQM reporter: unknown framework "${frameworkId}"`);
  loadForFramework(framework);

  return class VitestCqmReporter {
    constructor() {
      this.records = [];
      this.startTime = new Date();
    }

    onInit() {
      this.records = [];
      this.startTime = new Date();
    }

    onTestCaseResult(testCase) {
      if (!testCase) return;
      this.records.push(toRecordFromTestCase(testCase));
    }

    async onTestRunEnd(...args) {
      const BANNER = '================ CQM REPORT ================';
      process.stderr.write(`\n${BANNER}\n`);

      if (!cqmEnabled()) {
        process.stderr.write(
          '[CqmReporter] DISABLED — CQM_INTEGRATION is not 1/true/yes; skipping CQM publish.\n'
        );
        process.stderr.write(`${BANNER}\n\n`);
        return;
      }

      const testModules = pickTestModulesArg(args);
      const fromModules = collectFromTestModules(testModules);
      const records = fromModules.length > 0 ? fromModules : this.records;

      const log = {
        info: (msg) => process.stderr.write(`[CqmReporter] ${msg}\n`),
        warn: (msg) => process.stderr.write(`[CqmReporter] ${msg}\n`)
      };

      try {
        const outcome = await publishOne({ framework, records, startTime: this.startTime, log });
        if (outcome.published > 0) {
          log.info(
            `SUCCESS — Inserted automation_run=${outcome.automationRunId}, tests=${outcome.published} ` +
              `(passed=${outcome.passed}, failed=${outcome.failed}, skipped=${outcome.skipped}).`
          );
        } else if (outcome.skippedReason) {
          log.warn(`Skipped publish: ${outcome.skippedReason}`);
        }
      } catch (error) {
        log.warn(`FAILED — ${error.stack || error.message}`);
      }
      process.stderr.write(`${BANNER}\n\n`);
    }
  };
}

module.exports = makeVitestCqmReporter;
