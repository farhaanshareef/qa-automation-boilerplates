'use strict';

// WebdriverIO TestRail reporter. WDIO requires reporters to extend
// @wdio/reporter#Reporter and to expose `isSynchronised` so the runner waits
// for async publish work before exiting.
//
// Mobile-Automation loads this from its config like:
//   const TestRailReporter = require('@hybrid/core/reporters/wdio/testrailReporter.cjs')('mobile');

const path = require('node:path');
const { byId } = require('../../frameworks.cjs');
const { loadForFramework, asBool } = require('../../env/envLoader.cjs');
const { publishRecords } = require('../../testrail/publishRecords.cjs');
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
    `WDIO TestRail reporter requires @wdio/reporter in the framework's node_modules. Got: ${lastErr && lastErr.message}`
  );
}

function makeWdioTestRailReporter(frameworkId) {
  const framework = byId(frameworkId);
  if (!framework) throw new Error(`WDIO TestRail reporter: unknown framework "${frameworkId}"`);
  loadForFramework(framework);
  const Base = loadWdioReporterBase(framework.rootAbs);

  return class WdioTestRailReporter extends Base {
    constructor(options = {}) {
      super(Object.assign({ stdout: false }, options));
      this._framework = framework;
      this.records = [];
      this._publishDone = true;
    }

    get isSynchronised() {
      return this._publishPromise ? this._publishDone : true;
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
          process.stderr.write(`[TestRail] Publish failed: ${err.message}\n`);
        })
        .finally(() => {
          this._publishDone = true;
        });
    }

    async _publish() {
      if (!asBool(process.env.TESTRAIL_INTEGRATION)) {
        process.stderr.write('[TestRail] Disabled (TESTRAIL_INTEGRATION not true); skipping publish.\n');
        return;
      }
      if (this.records.length === 0) {
        process.stderr.write('[TestRail] No test results collected — nothing to publish.\n');
        return;
      }

      const outcome = await publishRecords({ framework, records: this.records });
      if (outcome.published > 0) {
        process.stderr.write(`[TestRail] Published ${outcome.published} result(s) to run ${outcome.runId}.\n`);
      } else if (outcome.skippedReason) {
        process.stderr.write(`[TestRail] Skipped publish: ${outcome.skippedReason}\n`);
      }
    }
  };
}

module.exports = makeWdioTestRailReporter;
