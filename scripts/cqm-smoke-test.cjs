#!/usr/bin/env node
'use strict';

// Standalone CQM publisher (no Appium). Inserts ONE automation_run + ONE
// fake test_case_execution row using the same AWS-first / direct-fallback
// chain the WDIO reporter uses, then prints the new ids so you can verify
// in the DB without running the full mobile suite.

require('../src/reporting/envLoader.cjs');
const { execSync } = require('node:child_process');
const direct = require('../src/reporting/cqm/directCqmPublisher.cjs');
const aws = require('../src/reporting/cqm/awsCqmPublisher.cjs');
const cqmDb = require('../src/reporting/cqm/cqmDb.cjs');
const { trimmed, firstOf } = require('../src/reporting/envLoader.cjs');

const DEFAULT_TIMEZONE = 'Asia/Karachi';

function log(msg) { process.stderr.write(`[cqmSmokeTest] ${msg}\n`); }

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

function resolveComponentKey() {
  const explicit = trimmed('COMPONENT_KEY');
  if (explicit) return explicit;
  const fallback = firstOf('COMPONENT_KEY_MOBILE', 'COMPONENT_KEY_API', 'COMPONENT_KEY_UI');
  if (!fallback) throw new Error('COMPONENT_KEY is required (.env)');
  return fallback;
}

function resolveCommitId() {
  const explicit = firstOf('COMMIT_ID', 'CQM_COMMIT_ID');
  if (explicit) return explicit;
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'smoke-test';
  }
}

async function openConnection() {
  const directForced = direct.directDbForced();
  const directForbidden = direct.directDbDisabledExplicitly();
  const directAvailable = direct.directDbAvailable();
  const awsReady = aws.awsPathConfigured();

  if (directForced) {
    log('CQM_DIRECT_DB=1 -> using DIRECT path only.');
    return openDirect();
  }
  if (awsReady) {
    log('AWS configured (preferred). Trying AWS first…');
    try {
      return await aws.open();
    } catch (err) {
      log(`AWS path failed: ${err.message}`);
      if (directAvailable && !directForbidden) {
        log('Falling back to DIRECT (DB_* env detected).');
        return openDirect();
      }
      throw err;
    }
  }
  if (directAvailable && !directForbidden) {
    log('AWS env incomplete; using DIRECT path.');
    return openDirect();
  }
  throw new Error(
    'No usable CQM path: AWS env incomplete and ' +
      (directForbidden
        ? 'direct DB explicitly disabled (CQM_DIRECT_DB=0).'
        : 'direct DB env (DB_HOST/USER/PASSWORD/NAME) not populated.')
  );
}

async function openDirect() {
  const cfg = direct.resolveDirectDbConfig();
  direct.validate(cfg);
  return direct.open(cfg);
}

async function main() {
  log('================ CQM SMOKE TEST ================');
  const handle = await openConnection();
  try {
    log(`DB connection established (local tunnel port=${handle.tunnel.localPort}).`);

    const componentKey = resolveComponentKey();
    const componentId = await cqmDb.lookupComponentIdByKey(handle.conn, componentKey);
    log(`Resolved COMPONENT_KEY '${componentKey}' -> component_id=${componentId}`);

    const commitId = resolveCommitId();
    const now = new Date();
    const tsNow = formatDateTime(now);
    const tsThen = formatDateTime(new Date(now.getTime() - 1000));

    const runId = await cqmDb.insertAutomationRun(handle.conn, {
      component_id: componentId,
      master_branch_commit_id: commitId,
      total_test_cases: 1,
      total_test_passed: 1,
      total_test_failed: 0,
      total_test_skipped: 0,
      execution_start_time: tsThen,
      execution_end_time: tsNow,
      executed_at: tsNow
    });
    log(`INSERT automation_run -> id=${runId}`);

    const inserted = await cqmDb.insertTestExecutions(handle.conn, runId, [
      {
        test_case_name: 'cqmSmokeTest -- standalone publish from Mobile boilerplate',
        test_case_status: 'Passed',
        failure_reason: null,
        test_start_time: tsThen,
        test_end_time: tsNow,
        recorded_at: tsNow
      }
    ]);
    log(`INSERT test_case_execution -> rows=${inserted}`);

    log(`SUCCESS — automation_run id=${runId} (component_id=${componentId}, commit=${commitId}).`);
    log('Verify with:');
    log(`  SELECT ar.id, ar.component_id, rc.component_key, rc.venturedive_id, ar.master_branch_commit_id`);
    log(`    FROM automation_run ar JOIN repo_component rc ON rc.id = ar.component_id WHERE ar.id = ${runId};`);
  } finally {
    try { await handle.close(); } catch { /* ignore */ }
  }
  log('================================================');
}

main().catch((err) => {
  process.stderr.write(`[cqmSmokeTest] FAILED: ${err.message}\n${err.stack ? err.stack + '\n' : ''}`);
  process.exit(1);
});
