#!/usr/bin/env node
'use strict';

// Create a fresh TestRail run that includes every case currently in
// caseMapping.json, then write the new run id + URL to runContext.json so
// `npm run android` / `npm run ios` know where to publish results.

require('../src/reporting/envLoader.cjs');
const config = require('../src/reporting/testrail/testRailConfig.cjs');
const TestRailClient = require('../src/reporting/testrail/testRailClient.cjs');
const MappingStore = require('../src/reporting/testrail/mappingStore.cjs');

function log(msg) {
  process.stderr.write(`[testRailCreateRun] ${msg}\n`);
}

function timestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  );
}

async function main() {
  const cfg = config.load();
  if (!config.hasRequired(cfg)) {
    throw new Error(
      'Missing TESTRAIL_URL / TESTRAIL_USERNAME / TESTRAIL_PASSWORD / TESTRAIL_PROJECT_ID — populate .env first.'
    );
  }

  const store = new MappingStore(config.DEFAULT_MAPPING_FILE, config.DEFAULT_RUN_CONTEXT_FILE);
  const mapping = store.loadMapping();
  const caseIds = Object.values(mapping);
  if (caseIds.length === 0) {
    throw new Error(
      `caseMapping.json is empty. Run \`npm run testrail:import\` first to populate it from ${cfg.testCasesFile}.`
    );
  }

  const client = new TestRailClient(cfg.url, cfg.username, cfg.password);
  const runName = `${cfg.runName} - ${cfg.environment} - ${timestamp()}`;
  log(`Creating TestRail run "${runName}" with ${caseIds.length} case(s)…`);

  const run = await client.addRun(cfg.projectId, {
    name: runName,
    include_all: false,
    case_ids: caseIds
  });
  if (!run || !run.id) {
    throw new Error(`add_run did not return an id. Response: ${JSON.stringify(run)}`);
  }

  const runUrl = `${cfg.url.replace(/\/+$/, '')}/index.php?/runs/view/${run.id}`;
  const ctx = {
    runId: run.id,
    runUrl,
    runName,
    caseIds,
    createdAt: new Date().toISOString()
  };
  store.saveRunContext(ctx);
  log(`Created run ${run.id}: ${runUrl}`);
  log(`Wrote ${config.DEFAULT_RUN_CONTEXT_FILE}`);
}

main().catch((err) => {
  process.stderr.write(`[testRailCreateRun] FAILED: ${err.message}\n${err.stack ? err.stack + '\n' : ''}`);
  process.exit(1);
});
