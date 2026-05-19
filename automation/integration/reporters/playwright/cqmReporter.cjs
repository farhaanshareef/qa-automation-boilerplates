'use strict';

// Playwright CQM reporter.

const { byId } = require('../../frameworks.cjs');
const { loadForFramework } = require('../../env/envLoader.cjs');
const { publishOne, cqmEnabled } = require('../../cqm/publishRecords.cjs');
const { fromPlaywrightTest } = require('../adapters/fromPlaywright.cjs');

function makePlaywrightCqmReporter(frameworkId) {
  const framework = byId(frameworkId);
  if (!framework) throw new Error(`Playwright CQM reporter: unknown framework "${frameworkId}"`);
  loadForFramework(framework);

  return class PlaywrightCqmReporter {
    constructor() {
      this.records = [];
      this.startTime = new Date();
    }

    onBegin() {
      this.records = [];
      this.startTime = new Date();
    }

    onTestEnd(test, result) {
      this.records.push(fromPlaywrightTest(test, result));
    }

    async onEnd() {
      const BANNER = '================ CQM REPORT ================';
      process.stderr.write(`\n${BANNER}\n`);

      if (!cqmEnabled()) {
        process.stderr.write('[CqmReporter] DISABLED — CQM_INTEGRATION is not 1/true/yes.\n');
        process.stderr.write(`${BANNER}\n\n`);
        return;
      }

      const log = {
        info: (msg) => process.stderr.write(`[CqmReporter] ${msg}\n`),
        warn: (msg) => process.stderr.write(`[CqmReporter] ${msg}\n`)
      };

      try {
        const outcome = await publishOne({ framework, records: this.records, startTime: this.startTime, log });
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

module.exports = makePlaywrightCqmReporter;
