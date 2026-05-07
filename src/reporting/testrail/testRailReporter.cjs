'use strict';

// WebdriverIO reporter that publishes results to TestRail at the end of the
// run. Disabled by default — opt in by setting TESTRAIL_INTEGRATION=true.
//
// Status mapping:
//   passed  -> 1
//   failed  -> 5
//   skipped -> NOT POSTED (TestRail rejects status_id 3 (Untested) — those
//              cases stay Untested in the run, which is the correct semantics
//              for "did not execute").

const Reporter = require('@wdio/reporter').default;
const config = require('./testRailConfig.cjs');
const TestRailClient = require('./testRailClient.cjs');
const MappingStore = require('./mappingStore.cjs');
const { fromWdioTest, extractAutomationIds } = require('../reporterUtils.cjs');

const STATUS_PASSED = 1;
const STATUS_FAILED = 5;

function buildComment(record, tcId) {
  const ok = record.status === 'passed';
  const lines = [];
  lines.push(ok ? 'Automated test passed.' : 'Automated test failed.');
  lines.push('');
  lines.push(`Automation Case ID: ${tcId}`);
  lines.push(`Test: ${record.fullTitle || record.title}`);
  if (record.filePath) lines.push(`File: ${record.filePath}`);
  if (!ok && record.errorMessage) {
    lines.push('');
    lines.push('Error:');
    lines.push(record.errorMessage);
  }
  return lines.join('\n');
}

function elapsedFor(durationMs) {
  return `${Math.max(1, Math.ceil(durationMs / 1000))}s`;
}

function buildResult(record, tcId, caseId, cfg) {
  const result = {
    case_id: caseId,
    status_id: record.status === 'passed' ? STATUS_PASSED : STATUS_FAILED,
    comment: buildComment(record, tcId),
    elapsed: elapsedFor(record.durationMs)
  };
  if (cfg.customExecutionernameId !== undefined) {
    result.custom_executionername = cfg.customExecutionernameId;
  }
  return result;
}

function logLine(msg) {
  process.stderr.write(`${new Date().toISOString()} | [TestRail] ${msg}\n`);
}

class TestRailReporter extends Reporter {
  constructor(options = {}) {
    super(Object.assign({ stdout: false }, options));
    this.records = [];
  }

  // WDIO calls `isSynchronised` to know when async work is done. Promise
  // assigned during `onRunnerEnd` keeps WDIO from exiting early.
  get isSynchronised() {
    return this._publishPromise ? this._publishDone : true;
  }

  onTestPass(test)  { this.records.push(fromWdioTest(test, 'passed')); }
  onTestFail(test)  { this.records.push(fromWdioTest(test, 'failed')); }
  onTestSkip(test)  { this.records.push(fromWdioTest(test, 'skipped')); }
  onTestRetry(test) { this.records.push(fromWdioTest(test, 'failed')); }

  onRunnerEnd() {
    this._publishDone = false;
    this._publishPromise = this._publish()
      .catch((err) => {
        logLine(`Publish failed: ${err.message}`);
      })
      .finally(() => {
        this._publishDone = true;
      });
  }

  async _publish() {
    const cfg = config.load();

    if (!cfg.enabled) {
      logLine('Disabled (set TESTRAIL_INTEGRATION=true to enable). Skipping publish.');
      return;
    }
    if (!config.hasRequired(cfg)) {
      logLine('Missing TESTRAIL_URL / TESTRAIL_USERNAME / TESTRAIL_PASSWORD / TESTRAIL_PROJECT_ID. Skipping publish.');
      return;
    }
    if (this.records.length === 0) {
      logLine('No test results collected from this run — nothing to publish.');
      return;
    }

    const store = new MappingStore(config.DEFAULT_MAPPING_FILE, config.DEFAULT_RUN_CONTEXT_FILE);
    const mapping = store.loadMapping();
    const runContext = store.loadRunContext();

    const runId = runContext && runContext.runId;
    if (!runId) {
      logLine(`No runId in ${config.DEFAULT_RUN_CONTEXT_FILE}. Run \`npm run testrail:create-run\` first.`);
      return;
    }

    const resultsByCaseId = new Map();
    let skippedCount = 0;
    let unmappedCount = 0;

    for (const rec of this.records) {
      if (rec.status === 'skipped') {
        skippedCount += 1;
        continue;
      }
      let tcIds = extractAutomationIds(rec.fullTitle || rec.title);
      if (tcIds.length === 0 && rec.fullTitle) tcIds = extractAutomationIds(rec.title);
      for (const tcId of tcIds) {
        const caseId = mapping[tcId];
        if (!caseId) {
          unmappedCount += 1;
          logLine(`No mapping for ${tcId} — skipping. Run \`npm run testrail:import\` to refresh caseMapping.json.`);
          continue;
        }
        resultsByCaseId.set(caseId, buildResult(rec, tcId, caseId, cfg));
      }
    }

    if (skippedCount > 0) {
      logLine(
        `Filtered ${skippedCount} skipped record(s) — TestRail rejects status_id 3 (Untested); ` +
          'those cases stay Untested in the run.'
      );
    }

    if (resultsByCaseId.size === 0) {
      logLine(
        `Nothing to post (mapped=0, skipped=${skippedCount}, unmapped=${unmappedCount}). ` +
          'Check that test names contain TC-MOBILE-NNN and caseMapping.json is up to date.'
      );
      return;
    }

    const client = new TestRailClient(cfg.url, cfg.username, cfg.password);
    const results = Array.from(resultsByCaseId.values());
    const data = await client.addResultsForCases(runId, results);
    assertAddResultsOk(data);
    logLine(`Published ${results.length} result(s) to run ${runId}.`);
  }
}

function assertAddResultsOk(data) {
  if (!data) return;
  const rows = Array.isArray(data) ? data : data.results;
  if (!Array.isArray(rows) || rows.length === 0) return;

  const errors = [];
  let rejected = 0;
  for (const row of rows) {
    if (row && typeof row.error === 'string' && row.error) {
      rejected += 1;
      if (errors.length < 3) {
        errors.push(`${row.case_id ?? '?'}: ${row.error}`);
      }
    }
  }
  if (rejected > 0) {
    throw new Error(
      `TestRail add_results_for_cases rejected ${rejected}/${rows.length} row(s). Examples: ${errors.join('; ')}`
    );
  }
}

module.exports = TestRailReporter;
module.exports.default = TestRailReporter;
