'use strict';

// Playwright TestRail reporter. The framework-specific reporter file is a
// one-liner that calls makePlaywrightTestRailReporter('orangehrm') and
// re-exports the result.

const { byId } = require('../../frameworks.cjs');
const { loadForFramework, asBool } = require('../../env/envLoader.cjs');
const { publishRecords } = require('../../testrail/publishRecords.cjs');
const { fromPlaywrightTest } = require('../adapters/fromPlaywright.cjs');

function makePlaywrightTestRailReporter(frameworkId) {
  const framework = byId(frameworkId);
  if (!framework) throw new Error(`Playwright TestRail reporter: unknown framework "${frameworkId}"`);
  loadForFramework(framework);

  return class PlaywrightTestRailReporter {
    constructor() {
      this.recordsByAutomationId = new Map();
    }

    onTestEnd(test, result) {
      const record = fromPlaywrightTest(test, result);
      const tcIds = (record.fullTitle || record.title || '').match(framework.tcIdRegexCompiled || /[A-Z]+-[A-Z]+-\d+/g) || [];
      for (const tcId of tcIds) {
        this.recordsByAutomationId.set(tcId, record);
      }
    }

    async onEnd() {
      if (!asBool(process.env.TESTRAIL_INTEGRATION)) return;
      const records = Array.from(this.recordsByAutomationId.values());
      try {
        const outcome = await publishRecords({ framework, records });
        if (outcome.published > 0) {
          // eslint-disable-next-line no-console
          console.log(`[TestRail] Published ${outcome.published} result(s) to run ${outcome.runId}.`);
        } else if (outcome.skippedReason) {
          // eslint-disable-next-line no-console
          console.warn(`[TestRail] Skipped publish: ${outcome.skippedReason}`);
        }
      } catch (error) {
        // eslint-disable-next-line no-console
        console.warn(`[TestRail] Failed to publish results: ${error.message}`);
      }
    }
  };
}

module.exports = makePlaywrightTestRailReporter;
