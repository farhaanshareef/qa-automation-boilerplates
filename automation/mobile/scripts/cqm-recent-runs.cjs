#!/usr/bin/env node
'use strict';

// Read-only: list the latest N rows from `automation_run` joined to
// `repo_component`. Use this to verify a publish landed without trusting a
// possibly-cached dashboard.

const { byId } = require('../../integration/frameworks.cjs');
const { loadForFramework, WORKSPACE_ROOT } = require('../../integration/env/envLoader.cjs');
const direct = require('../../integration/cqm/directPublisher.cjs');
const aws = require('../../integration/cqm/awsPublisher.cjs');

loadForFramework(byId('mobile'));

function log(msg) { process.stderr.write(`[cqmRecentRuns] ${msg}\n`); }

async function openConnection() {
  if (direct.directDbForced()) return openDirect();
  if (aws.awsPathConfigured()) {
    try {
      return await aws.open({ projectRoot: WORKSPACE_ROOT });
    } catch (err) {
      log(`AWS path failed: ${err.message}`);
      if (direct.directDbAvailable() && !direct.directDbDisabledExplicitly()) {
        log('Falling back to DIRECT.');
        return openDirect();
      }
      throw err;
    }
  }
  if (direct.directDbAvailable() && !direct.directDbDisabledExplicitly()) return openDirect();
  throw new Error('No usable CQM path. Check AWS_* / DB_* env.');
}

async function openDirect() {
  return direct.open(direct.resolveDirectDbConfig(), { projectRoot: WORKSPACE_ROOT });
}

function pad(s, n) { return String(s == null ? '<null>' : s).padEnd(n); }
function trunc(s, n) { const x = String(s == null ? '<null>' : s); return x.length <= n ? x : `${x.slice(0, n - 1)}…`; }

async function main() {
  let limit = 10;
  let componentFilter = null;

  for (const arg of process.argv.slice(2)) {
    if (/^\d+$/.test(arg)) limit = Math.min(200, Math.max(1, parseInt(arg, 10)));
    else componentFilter = arg;
  }

  const handle = await openConnection();
  try {
    const wherePart = componentFilter ? 'WHERE rc.component_key = ? OR rc.venturedive_id = ?' : '';
    const params = componentFilter ? [componentFilter, componentFilter] : [];
    const sql =
      'SELECT ar.id, ar.component_id, rc.component_key, rc.venturedive_id,' +
      ' ar.master_branch_commit_id AS commit_id,' +
      ' ar.total_test_cases   AS total,' +
      ' ar.total_test_passed  AS pass,' +
      ' ar.total_test_failed  AS fail,' +
      ' ar.total_test_skipped AS skip,' +
      ' ar.execution_start_time, ar.execution_end_time, ar.executed_at' +
      ' FROM automation_run ar' +
      ' JOIN repo_component rc ON rc.id = ar.component_id' +
      ` ${wherePart} ORDER BY ar.id DESC LIMIT ${limit}`;
    const [rows] = await handle.conn.query(sql, params);

    log(`Latest ${limit} automation_run row(s)${componentFilter ? ` for '${componentFilter}'` : ''}:`);
    log(
      `  ${pad('id', 7)} | ${pad('component_key', 35)} | ${pad('commit_id', 25)} | ` +
        `${pad('total', 5)} | ${pad('pass', 5)} | ${pad('fail', 5)} | ${pad('skip', 5)} | ` +
        `${pad('exec_start', 19)} | ${pad('executed_at', 19)}`
    );
    log(`  ${'-'.repeat(170)}`);
    for (const r of rows) {
      log(
        `  ${pad(r.id, 7)} | ${pad(r.component_key, 35)} | ${pad(trunc(r.commit_id, 25), 25)} | ` +
          `${pad(r.total, 5)} | ${pad(r.pass, 5)} | ${pad(r.fail, 5)} | ${pad(r.skip, 5)} | ` +
          `${pad(toStr(r.execution_start_time), 19)} | ${pad(toStr(r.executed_at), 19)}`
      );
    }
    log(`${rows.length} row(s).`);
  } finally {
    try { await handle.close(); } catch { /* ignore */ }
  }
}

function toStr(d) {
  if (!d) return null;
  if (d instanceof Date) return d.toISOString().slice(0, 19).replace('T', ' ');
  return String(d).slice(0, 19);
}

main().catch((err) => {
  process.stderr.write(`[cqmRecentRuns] FAILED: ${err.message}\n${err.stack ? err.stack + '\n' : ''}`);
  process.exit(1);
});
