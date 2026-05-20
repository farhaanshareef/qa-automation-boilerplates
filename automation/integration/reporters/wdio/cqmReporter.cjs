'use strict';

// WebdriverIO CQM reporter.

const path = require('node:path');
const { byId } = require('../../frameworks.cjs');
const { loadForFramework } = require('../../env/envLoader.cjs');
const { publishOne, cqmEnabled } = require('../../cqm/publishRecords.cjs');
const { pushWdioRecord } = require('./recordCollect.cjs');

const reporterBaseByRoot = new Map();

function loadWdioReporterBase(frameworkRoot) {
  const cacheKey = frameworkRoot || '__default__';
  if (reporterBaseByRoot.has(cacheKey)) {
    return reporterBaseByRoot.get(cacheKey);
  }
  const candidates = frameworkRoot
    ? [path.join(frameworkRoot, 'node_modules', '@wdio', 'reporter')]
    : [];
  candidates.push('@wdio/reporter');

  let lastErr;
  for (const id of candidates) {
    try {
      const Base = require(id).default;
      reporterBaseByRoot.set(cacheKey, Base);
      return Base;
    } catch (err) {
      lastErr = err;
    }
  }
  throw new Error(
    `WDIO CQM reporter requires @wdio/reporter in the framework's node_modules. Got: ${lastErr && lastErr.message}`
  );
}

function makeWdioCqmReporter(frameworkId) {
  const framework = byId(frameworkId);
  if (!framework) throw new Error(`WDIO CQM reporter: unknown framework "${frameworkId}"`);
  loadForFramework(framework);
  const Base = loadWdioReporterBase(framework.rootAbs);

  return class WdioCqmReporter extends Base {
    constructor(options = {}) {
      super(Object.assign({ stdout: false }, options));
      this._framework = framework;
      this.records = [];
      this.startTime = new Date();
      this._publishDone = true;
    }

    get isSynchronised() {
      return this._publishPromise ? this._publishDone : true;
    }

    onRunnerStart() {
      this.records = [];
      this.startTime = new Date();
    }

    onTestPass(test) {
      pushWdioRecord(this.records, test, 'passed', this._framework);
    }

    onTestFail(test) {
      pushWdioRecord(this.records, test, 'failed', this._framework);
    }

    onTestSkip(test) {
      pushWdioRecord(this.records, test, 'skipped', this._framework);
    }

    onTestRetry(test) {
      pushWdioRecord(this.records, test, 'failed', this._framework);
    }

    onRunnerEnd() {
      this._publishDone = false;
      this._publishPromise = this._publish()
        .catch((err) => {
          process.stderr.write(`[CqmReporter] FAILED — ${err.stack || err.message}\n`);
        })
        .finally(() => {
          this._publishDone = true;
        });
    }

    async _publish() {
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

      const outcome = await publishOne({ framework, records: this.records, startTime: this.startTime, log });
      if (outcome.published > 0) {
        log.info(
          `SUCCESS — Inserted automation_run=${outcome.automationRunId}, tests=${outcome.published} ` +
            `(passed=${outcome.passed}, failed=${outcome.failed}, skipped=${outcome.skipped}).`
        );
      } else if (outcome.skippedReason) {
        log.warn(`Skipped publish: ${outcome.skippedReason}`);
      }
      process.stderr.write(`${BANNER}\n\n`);
    }
  };
}

module.exports = makeWdioCqmReporter;
