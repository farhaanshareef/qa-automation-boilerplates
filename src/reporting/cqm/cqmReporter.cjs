'use strict';

// WebdriverIO reporter that pushes results to the CQM (Sonar metrics) MySQL
// database at end of run. Disabled by default — opt in with CQM_INTEGRATION=1.
//
// Routing precedence:
//   1. CQM_DIRECT_DB=1                  → DIRECT only, skip AWS
//   2. AWS env complete                 → AWS first, fall back to DIRECT iff
//                                         DB_* populated AND CQM_DIRECT_DB ≠ 0
//   3. AWS incomplete + DB_* populated  → DIRECT only
//   4. neither                          → log warning, skip publish

const Reporter = require('@wdio/reporter').default;
const { execSync } = require('node:child_process');
const direct = require('./directCqmPublisher.cjs');
const aws = require('./awsCqmPublisher.cjs');
const cqmDb = require('./cqmDb.cjs');
const { fromWdioTest } = require('../reporterUtils.cjs');
const { trimmed, firstOf } = require('../envLoader.cjs');

const DEFAULT_TIMEZONE = 'Asia/Karachi';
const FAILURE_REASON_HARD_LIMIT = 250;
const FAILURE_REASON_LINE_LIMIT = 2;

function logLine(msg) {
  process.stderr.write(`${new Date().toISOString()} | [CqmReporter] ${msg}\n`);
}

function cqmEnabled() {
  const v = (process.env.CQM_INTEGRATION || '').trim().toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}

function resolveComponentKey() {
  const explicit = trimmed('COMPONENT_KEY');
  if (explicit) return explicit;
  return firstOf('COMPONENT_KEY_MOBILE', 'COMPONENT_KEY_API', 'COMPONENT_KEY_UI') ||
    (() => { throw new Error('COMPONENT_KEY is required (.env)'); })();
}

function resolveCommitId() {
  const explicit = firstOf('COMMIT_ID', 'CQM_COMMIT_ID');
  if (explicit) return explicit;
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'unknown';
  }
}

function formatDateTime(date) {
  const tz = trimmed('CQM_TIMEZONE') || DEFAULT_TIMEZONE;
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  });
  const parts = {};
  for (const p of fmt.formatToParts(date)) if (p.type !== 'literal') parts[p.type] = p.value;
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}

function cleanFailureReason(message) {
  if (!message) return '';
  const noAnsi = message.replace(/\u001B\[[;\d]*m/g, '');
  const lines = noAnsi.split(/\r?\n/);
  const filtered = lines.filter((l) => /Expected|Received|Error|Timed out|expect|assert/i.test(l));
  const picked = filtered.slice(0, FAILURE_REASON_LINE_LIMIT).join(' ').trim() ||
    noAnsi.trim().slice(0, FAILURE_REASON_HARD_LIMIT);
  return picked.slice(0, FAILURE_REASON_HARD_LIMIT);
}

function formatScenarioTitle(record) {
  return ((record.fullTitle || record.title || '').replace(/\s+@\S+/g, '')).trim();
}

function decideRouting() {
  const directAvailable = direct.directDbAvailable();
  const directForced = direct.directDbForced();
  const directForbidden = direct.directDbDisabledExplicitly();
  const awsReady = aws.awsPathConfigured();

  if (directForced) {
    return { primary: 'direct', fallback: null, reason: 'CQM_DIRECT_DB=1 forces direct DB; AWS path skipped.' };
  }
  if (awsReady) {
    return {
      primary: 'aws',
      fallback: directAvailable && !directForbidden ? 'direct' : null,
      reason:
        directAvailable && !directForbidden
          ? 'AWS configured (preferred); direct DB available as fallback.'
          : directForbidden
            ? 'AWS configured (preferred); direct fallback disabled by CQM_DIRECT_DB=0.'
            : 'AWS configured (preferred); no direct fallback (DB_* not set).'
    };
  }
  if (directAvailable && !directForbidden) {
    return { primary: 'direct', fallback: null, reason: 'AWS env incomplete; falling through to direct DB.' };
  }
  return {
    primary: null,
    fallback: null,
    reason:
      'Neither path is usable: AWS env incomplete and ' +
      (directForbidden
        ? 'direct DB explicitly disabled (CQM_DIRECT_DB=0).'
        : 'direct DB env (DB_HOST/USER/PASSWORD/NAME) not populated.')
  };
}

class CqmReporter extends Reporter {
  constructor(options = {}) {
    super(Object.assign({ stdout: false }, options));
    this.records = [];
    this.totalPassed = 0;
    this.totalFailed = 0;
    this.totalSkipped = 0;
    this.startTime = new Date();
  }

  get isSynchronised() {
    return this._publishPromise ? this._publishDone : true;
  }

  onRunnerStart() {
    this.records = [];
    this.totalPassed = 0;
    this.totalFailed = 0;
    this.totalSkipped = 0;
    this.startTime = new Date();
  }

  onTestPass(test) {
    this._record(fromWdioTest(test, 'passed'));
  }

  onTestFail(test) {
    this._record(fromWdioTest(test, 'failed'));
  }

  onTestSkip(test) {
    this._record(fromWdioTest(test, 'skipped'));
  }

  onRunnerEnd() {
    this._publishDone = false;
    this._publishPromise = this._publish()
      .catch((err) => logLine(`FAILED — Failed to report to CQM DB: ${err.stack || err.message}`))
      .finally(() => { this._publishDone = true; });
  }

  _record(record) {
    if (record.status === 'passed')  this.totalPassed += 1;
    else if (record.status === 'skipped') this.totalSkipped += 1;
    else this.totalFailed += 1;

    const start = record.startedAt instanceof Date ? record.startedAt : new Date();
    const end = record.endedAt instanceof Date ? record.endedAt : new Date(start.getTime());
    let status;
    if (record.status === 'passed') status = 'Passed';
    else if (record.status === 'skipped') status = 'Skipped';
    else status = 'Failed';

    this.records.push({
      test_case_name: formatScenarioTitle(record),
      test_case_status: status,
      failure_reason:
        status === 'Failed' ? cleanFailureReason(record.errorMessage || 'Unknown error') : null,
      test_start_time: formatDateTime(start),
      test_end_time: formatDateTime(end),
      recorded_at: formatDateTime(new Date())
    });
  }

  async _publish() {
    process.stderr.write('\n================ CQM REPORT ================\n');

    if (!cqmEnabled()) {
      logLine('Disabled — CQM_INTEGRATION is not 1/true/yes; skipping CQM publish.');
      process.stderr.write('============================================\n\n');
      return;
    }

    logLine(
      `Collected ${this.records.length} test(s) ` +
        `(passed=${this.totalPassed}, failed=${this.totalFailed}, skipped=${this.totalSkipped}).`
    );

    const decision = decideRouting();
    logLine(`Routing — ${decision.reason}`);

    if (!decision.primary) {
      logLine('No usable CQM path. Skipping publish.');
      process.stderr.write('============================================\n\n');
      return;
    }

    let succeeded = false;
    let lastError = null;

    if (decision.primary === 'aws') {
      try {
        await this._runPath('aws');
        succeeded = true;
      } catch (err) {
        lastError = err;
        logLine(`AWS path failed: ${err.message}`);
        if (decision.fallback === 'direct') {
          logLine('Falling back to DIRECT (DB_* env detected; AWS unavailable).');
          try {
            await this._runPath('direct');
            succeeded = true;
            lastError = null;
          } catch (err2) {
            lastError = err2;
            logLine(`Direct fallback also failed: ${err2.message}`);
          }
        }
      }
    } else {
      try {
        await this._runPath('direct');
        succeeded = true;
      } catch (err) {
        lastError = err;
      }
    }

    if (!succeeded && lastError) {
      logLine(`FAILED — Failed to report to CQM DB: ${lastError.stack || lastError.message}`);
    }
    process.stderr.write('============================================\n\n');
  }

  async _runPath(path) {
    let handle;
    if (path === 'aws') {
      logLine('Mode: AWS (Secrets Manager + SSH tunnel + MySQL).');
      handle = await aws.open();
    } else {
      logLine('Mode: DIRECT (SSH tunnel + MySQL, no AWS Secrets Manager).');
      const cfg = direct.resolveDirectDbConfig();
      direct.validate(cfg);
      handle = await direct.open(cfg);
    }
    try {
      logLine(`DB connection established (local tunnel port=${handle.tunnel.localPort}).`);
      const componentKey = resolveComponentKey();
      const componentId = await cqmDb.lookupComponentIdByKey(handle.conn, componentKey);
      const commitId = resolveCommitId();
      const executionStart = formatDateTime(this.startTime);
      const executionEnd = formatDateTime(new Date());
      const total = this.totalPassed + this.totalFailed + this.totalSkipped;

      logLine(`Inserting automation_run for component=${componentKey} (id=${componentId}), commit=${commitId}.`);
      const automationRunId = await cqmDb.insertAutomationRun(handle.conn, {
        component_id: componentId,
        master_branch_commit_id: commitId,
        total_test_cases: total,
        total_test_passed: this.totalPassed,
        total_test_failed: this.totalFailed,
        total_test_skipped: this.totalSkipped,
        execution_start_time: executionStart,
        execution_end_time: executionEnd,
        executed_at: executionEnd
      });
      const inserted = await cqmDb.insertTestExecutions(handle.conn, automationRunId, this.records);
      logLine(`SUCCESS — Inserted automation_run=${automationRunId}, tests=${inserted} (${path} mode).`);
    } finally {
      try { await handle.close(); } catch { /* ignore */ }
    }
  }
}

module.exports = CqmReporter;
module.exports.default = CqmReporter;
