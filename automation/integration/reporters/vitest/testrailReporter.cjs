'use strict';

// Vitest 4.x TestRail reporter. The reporter file the framework loads is a
// thin wrapper around this class that injects the framework id (see
// Backend-Automation/reporters/testrailReporter.cjs).

const { byId } = require('../../frameworks.cjs');
const { loadForFramework } = require('../../env/envLoader.cjs');
const { publishRecords, shouldPublishFromEnv } = require('../../testrail/publishRecords.cjs');
const {
  pickTestModulesArg,
  collectFromTestModules,
  toRecordFromTestCase
} = require('../adapters/fromVitest.cjs');
const { asBool } = require('../../env/envLoader.cjs');

function makeVitestTestRailReporter(frameworkId) {
  const framework = byId(frameworkId);
  if (!framework) throw new Error(`Vitest TestRail reporter: unknown framework "${frameworkId}"`);
  loadForFramework(framework);

  return class VitestTestRailReporter {
    constructor() {
      this.records = [];
    }

    onInit() {
      this.records = [];
    }

    onTestCaseResult(testCase) {
      if (!testCase) return;
      this.records.push(toRecordFromTestCase(testCase));
    }

    async onTestRunEnd(...args) {
      const testModules = pickTestModulesArg(args);
      if (!shouldPublishFromEnv()) return;

      // The orchestrating `npm run testrail:execute` already runs the JUnit
      // fallback publish step after Vitest exits. When that flag is set, the
      // reporter no-ops to avoid double-publishing.
      if (asBool(process.env.VITEST_TESTRAIL_PUBLISH)) return;

      const fromModules = collectFromTestModules(testModules);
      const records = fromModules.length > 0 ? fromModules : this.records;
      if (records.length === 0) {
        process.stderr.write(
          '[TestRail] No test results on this reporter instance (Vitest worker pool). ' +
            'Results will still be published via the JUnit fallback when using testrail:execute.\n'
        );
        return;
      }

      try {
        const outcome = await publishRecords({ framework, records });
        if (outcome.published > 0) {
          process.stderr.write(`[TestRail] Published ${outcome.published} result(s) to run ${outcome.runId}.\n`);
        } else if (outcome.skippedReason) {
          process.stderr.write(`[TestRail] Skipped publish: ${outcome.skippedReason}\n`);
        }
      } catch (error) {
        process.stderr.write(`[TestRail] Failed to publish results: ${error.message}\n`);
      }
    }
  };
}

module.exports = makeVitestTestRailReporter;
