'use strict';

// End-of-run CQM publish helper. Used by every runner-specific CQM reporter
// AND by the orchestrating CLI when it aggregates results across frameworks.
//
// Two modes:
//   - publishOne(): single-framework, inserts one automation_run row using
//                   the local component_key + commit_id from env.
//   - publishGroups(): orchestrator mode — receives groupings keyed by
//                      (component_key, commit_id) and inserts ONE row per
//                      group with aggregated counts and merged test rows.

const { execSync } = require('node:child_process');
const path = require('node:path');
const aws = require('./awsPublisher.cjs');
const direct = require('./directPublisher.cjs');
const routing = require('./routing.cjs');
const cqmDb = require('./cqmDb.cjs');
const { trimmed, firstOf, asBool, WORKSPACE_ROOT } = require('../env/envLoader.cjs');
const { filterRecordsForCqm, isActiveForCqm } = require('../testFilter.cjs');

const FAILURE_REASON_HARD_LIMIT = 250;
const FAILURE_REASON_LINE_LIMIT = 2;

function cqmEnabled() {
  return asBool(process.env.CQM_INTEGRATION);
}

function resolveComponentKey(framework) {
  const explicit = trimmed('COMPONENT_KEY');
  if (explicit) return explicit;
  const preferred = [];
  if (framework && framework.id === 'backend') preferred.push('COMPONENT_KEY_BE', 'COMPONENT_KEY_API');
  if (framework && framework.id === 'orangehrm') preferred.push('COMPONENT_KEY_FE', 'COMPONENT_KEY_UI');
  if (framework && framework.id === 'mobile') preferred.push('COMPONENT_KEY_MOBILE');
  preferred.push('COMPONENT_KEY_BE', 'COMPONENT_KEY_FE', 'COMPONENT_KEY_UI', 'COMPONENT_KEY_API', 'COMPONENT_KEY_MOBILE');
  return firstOf(...preferred);
}

function resolveCommitId() {
  const explicit = firstOf('COMMIT_ID', 'CQM_COMMIT_ID');
  if (explicit) return explicit;
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'unknown';
  }
}

function formatDateTime(date) {
  const tz = trimmed('CQM_TIMEZONE') || 'Asia/Karachi';
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  const parts = {};
  for (const p of formatter.formatToParts(date)) if (p.type !== 'literal') parts[p.type] = p.value;
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}

function cleanFailureReason(message) {
  if (!message) return '';
  const noAnsi = message.replace(/\u001B\[[;\d]*m/g, '');
  const lines = noAnsi.split(/\r?\n/);
  const filtered = lines.filter((line) =>
    /Expected|Received|Error|Timed out|expect|assert/i.test(line)
  );
  const picked =
    filtered.slice(0, FAILURE_REASON_LINE_LIMIT).join(' ').trim() ||
    noAnsi.trim().slice(0, FAILURE_REASON_HARD_LIMIT);
  return picked.slice(0, FAILURE_REASON_HARD_LIMIT);
}

function recordToDbRow(record) {
  const start = record.startedAt instanceof Date ? record.startedAt : new Date();
  const end = record.endedAt instanceof Date ? record.endedAt : new Date(start.getTime());
  let status;
  if (record.status === 'passed' || record.status === 'pass') status = 'Passed';
  else if (record.status === 'skipped' || record.status === 'pending') status = 'Skipped';
  else status = 'Failed';

  const cleanTitle = (record.fullTitle || record.title || '').replace(/\s+@\S+/g, '').trim();
  return {
    test_case_name: cleanTitle,
    test_case_id: record.testCaseId || cleanTitle,
    test_case_status: status,
    failure_reason: status === 'Failed' ? cleanFailureReason(record.errorMessage || 'Unknown error') : null,
    test_start_time: formatDateTime(start),
    test_end_time: formatDateTime(end),
    recorded_at: formatDateTime(new Date())
  };
}

function tally(records) {
  let passed = 0;
  let failed = 0;
  let skipped = 0;
  for (const record of records) {
    const status = String(record.status || '').toLowerCase();
    if (status === 'passed' || status === 'pass') passed += 1;
    else if (status === 'skipped' || status === 'pending') skipped += 1;
    else failed += 1;
  }
  return { passed, failed, skipped, total: passed + failed + skipped };
}

async function openPath(decision, log) {
  if (decision.primary === 'aws') {
    log.info('Mode: AWS (Secrets Manager + SSH tunnel + MySQL).');
    return aws.open({ projectRoot: WORKSPACE_ROOT });
  }
  if (decision.primary === 'direct') {
    log.info('Mode: DIRECT (SSH tunnel + MySQL, no AWS Secrets Manager).');
    return direct.open(direct.resolveDirectDbConfig(), { projectRoot: WORKSPACE_ROOT });
  }
  throw new Error('No CQM path available');
}

async function publishOne({ framework, records, startTime, log = silentLog() }) {
  if (!cqmEnabled()) {
    log.info('Disabled — CQM_INTEGRATION is not 1/true/yes; skipping CQM publish.');
    return { published: 0, skippedReason: 'CQM_INTEGRATION is disabled' };
  }
  if (!Array.isArray(records) || records.length === 0) {
    return { published: 0, skippedReason: 'no records collected' };
  }

  let rowsForCqm = records;
  if (isActiveForCqm()) {
    const before = rowsForCqm.length;
    rowsForCqm = filterRecordsForCqm(rowsForCqm, framework);
    if (before !== rowsForCqm.length) {
      log.info(
        `Test filter — CQM counts use ${rowsForCqm.length} testcase(s) ` +
          `(excluded ${before - rowsForCqm.length} not in filter).`
      );
    }
    if (rowsForCqm.length === 0) {
      return { published: 0, skippedReason: 'no records matched the active test filter' };
    }
  }

  const componentKey = resolveComponentKey(framework);
  if (!componentKey) {
    return { published: 0, skippedReason: 'COMPONENT_KEY is not set' };
  }

  const counts = tally(rowsForCqm);
  const commitId = resolveCommitId();
  return runWithRouting({
    log,
    componentKey,
    commitId,
    counts,
    rows: rowsForCqm.map(recordToDbRow),
    startTime: startTime || new Date()
  });
}

async function publishGroups({ groups, log = silentLog() }) {
  // groups: Array<{ componentKey, commitId, records: TestRecord[], startTime?: Date, label?: string }>
  if (!cqmEnabled()) {
    log.info('Disabled — CQM_INTEGRATION is not 1/true/yes; skipping CQM publish.');
    return [];
  }
  if (!Array.isArray(groups) || groups.length === 0) return [];

  const decision = routing.decide();
  log.info(`Routing — ${decision.reason}`);
  if (!decision.primary) {
    log.warn('No usable CQM path. Skipping publish.');
    return [];
  }

  const handle = await tryOpen(decision, log);
  if (!handle) return [];
  const outcomes = [];
  try {
    for (const group of groups) {
      if (!group.componentKey) {
        outcomes.push({ ok: false, skippedReason: 'group missing componentKey', label: group.label });
        continue;
      }
      const counts = tally(group.records || []);
      const rows = (group.records || []).map(recordToDbRow);
      const startTime = group.startTime || new Date();

      try {
        const automationRunId = await insertRunAndTests({
          handle,
          componentKey: group.componentKey,
          commitId: group.commitId || 'unknown',
          counts,
          rows,
          startTime
        });
        log.info(
          `[CQM] ${group.label || group.componentKey}@${group.commitId}: ` +
            `automation_run=${automationRunId}, tests=${rows.length} ` +
            `(passed=${counts.passed}, failed=${counts.failed}, skipped=${counts.skipped}).`
        );
        outcomes.push({ ok: true, automationRunId, ...counts, label: group.label });
      } catch (err) {
        log.warn(`[CQM] ${group.label || group.componentKey} failed: ${err.message}`);
        outcomes.push({ ok: false, error: err.message, label: group.label });
      }
    }
  } finally {
    try {
      await handle.close();
    } catch {
      // best-effort
    }
  }
  return outcomes;
}

async function runWithRouting({ log, componentKey, commitId, counts, rows, startTime }) {
  const decision = routing.decide();
  log.info(`Routing — ${decision.reason}`);
  if (!decision.primary) {
    return { published: 0, skippedReason: decision.reason };
  }

  let succeeded = false;
  let automationRunId = null;
  let lastError = null;

  for (const path of effectivePaths(decision)) {
    const handle = await tryOpen({ primary: path, fallback: null, reason: '' }, log);
    if (!handle) continue;
    try {
      automationRunId = await insertRunAndTests({
        handle,
        componentKey,
        commitId,
        counts,
        rows,
        startTime
      });
      succeeded = true;
      break;
    } catch (err) {
      lastError = err;
      log.warn(`Path ${path} failed: ${err.message}`);
    } finally {
      try {
        await handle.close();
      } catch {
        // best-effort
      }
    }
  }

  if (!succeeded) {
    return { published: 0, skippedReason: lastError ? lastError.message : 'all CQM paths failed' };
  }
  return { published: rows.length, automationRunId, ...counts };
}

function effectivePaths(decision) {
  const list = [];
  if (decision.primary) list.push(decision.primary);
  if (decision.fallback) list.push(decision.fallback);
  return list;
}

async function tryOpen(decision, log) {
  try {
    return await openPath(decision, log);
  } catch (err) {
    log.warn(`Failed to open ${decision.primary} CQM path: ${err.message}`);
    return null;
  }
}

async function insertRunAndTests({ handle, componentKey, commitId, counts, rows, startTime }) {
  if (handle.legacy && handle.legacy.Insert_Records && handle.legacy.Insert_Test_Execution_Records) {
    // @test/integrations legacy path
    const componentId = await handle.legacy.getComponentIdByKey(handle.conn, componentKey);
    const executionStart = formatDateTime(startTime);
    const executionEnd = formatDateTime(new Date());
    const automationRunId = await handle.legacy.Insert_Records(
      handle.conn,
      componentId,
      commitId,
      counts.total,
      counts.passed,
      counts.failed,
      counts.skipped,
      executionStart,
      executionEnd,
      executionEnd
    );
    await handle.legacy.Insert_Test_Execution_Records(handle.conn, rows, automationRunId);
    return automationRunId;
  }

  const componentId = await cqmDb.lookupComponentIdByKey(handle.conn, componentKey);
  const executionStart = formatDateTime(startTime);
  const executionEnd = formatDateTime(new Date());
  const automationRunId = await cqmDb.insertAutomationRun(handle.conn, {
    component_id: componentId,
    master_branch_commit_id: commitId,
    total_test_cases: counts.total,
    total_test_passed: counts.passed,
    total_test_failed: counts.failed,
    total_test_skipped: counts.skipped,
    execution_start_time: executionStart,
    execution_end_time: executionEnd,
    executed_at: executionEnd
  });
  await cqmDb.insertTestExecutions(handle.conn, automationRunId, rows);
  return automationRunId;
}

function silentLog() {
  return {
    info: (msg) => process.stderr.write(`[CqmReporter] ${msg}\n`),
    warn: (msg) => process.stderr.write(`[CqmReporter] ${msg}\n`)
  };
}

module.exports = {
  publishOne,
  publishGroups,
  resolveComponentKey,
  resolveCommitId,
  formatDateTime,
  recordToDbRow,
  cleanFailureReason,
  tally,
  cqmEnabled
};
