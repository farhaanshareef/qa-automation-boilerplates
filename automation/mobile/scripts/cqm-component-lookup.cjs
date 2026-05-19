#!/usr/bin/env node
'use strict';

// Read-only: list rows from `repo_component` whose component_key,
// venturedive_id, or name matches a substring. Use this to find what is
// actually registered in CQM before inventing new keys.

const { byId } = require('../../integration/frameworks.cjs');
const { loadForFramework, WORKSPACE_ROOT } = require('../../integration/env/envLoader.cjs');
const direct = require('../../integration/cqm/directPublisher.cjs');
const aws = require('../../integration/cqm/awsPublisher.cjs');

loadForFramework(byId('mobile'));

function log(msg) { process.stderr.write(`[cqmLookup] ${msg}\n`); }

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

async function main() {
  const pattern = (process.argv[2] || '').trim();
  if (!pattern) {
    log('Pass a search pattern, e.g. `npm run cqm:lookup -- eduseekr`');
    process.exit(1);
  }

  const handle = await openConnection();
  try {
    const sql =
      'SELECT id, component_key, venturedive_id, name FROM repo_component' +
      ' WHERE component_key LIKE ? OR venturedive_id LIKE ? OR name LIKE ?' +
      ' ORDER BY component_key LIMIT 50';
    const like = `%${pattern}%`;
    const [rows] = await handle.conn.execute(sql, [like, like, like]);

    log(`Matches for '${pattern}':`);
    log(`  ${'id'.padEnd(6)} | ${'component_key'.padEnd(50)} | ${'venturedive_id'.padEnd(50)} | name`);
    log(`  ${'-'.repeat(140)}`);
    for (const r of rows) {
      log(
        `  ${String(r.id).padEnd(6)} | ${String(r.component_key || '<null>').padEnd(50)} | ` +
          `${String(r.venturedive_id || '<null>').padEnd(50)} | ${r.name || '<null>'}`
      );
    }
    log(`${rows.length} row(s).`);
  } finally {
    try { await handle.close(); } catch { /* ignore */ }
  }
}

main().catch((err) => {
  process.stderr.write(`[cqmLookup] FAILED: ${err.message}\n${err.stack ? err.stack + '\n' : ''}`);
  process.exit(1);
});
