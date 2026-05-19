#!/usr/bin/env node
'use strict';

// Smoke test for the CQM publish path. Opens the AWS or direct connection,
// runs a SELECT against repo_component, prints the resolved component id,
// and exits. Helps you verify SSH + DB credentials without running a full
// test suite.
//
//   npm run cqm:smoke               # uses workspace-level env defaults
//   npm run cqm:smoke -- --framework backend

const { parseArgs, selectFrameworks, banner, step } = require('./_cli.cjs');
const { loadForFramework } = require('../env/envLoader.cjs');
const routing = require('../cqm/routing.cjs');
const aws = require('../cqm/awsPublisher.cjs');
const direct = require('../cqm/directPublisher.cjs');
const cqmDb = require('../cqm/cqmDb.cjs');
const { resolveComponentKey, resolveCommitId } = require('../cqm/publishRecords.cjs');
const { WORKSPACE_ROOT } = require('../env/envLoader.cjs');

async function smokeOne(framework) {
  step(`CQM smoke — ${framework ? framework.displayName : 'workspace defaults'}`);
  if (framework) loadForFramework(framework);

  const decision = routing.decide();
  process.stderr.write(`  Routing: ${decision.reason}\n`);
  if (!decision.primary) {
    throw new Error('No usable CQM path');
  }

  const paths = [decision.primary];
  if (decision.fallback) paths.push(decision.fallback);

  let lastError;
  for (const path of paths) {
    let handle;
    try {
      handle =
        path === 'aws'
          ? await aws.open({ projectRoot: WORKSPACE_ROOT })
          : await direct.open(direct.resolveDirectDbConfig(), { projectRoot: WORKSPACE_ROOT });
      const componentKey = resolveComponentKey(framework);
      if (!componentKey) throw new Error('COMPONENT_KEY is not set');
      const componentId = await cqmDb.lookupComponentIdByKey(handle.conn, componentKey);
      const commitId = resolveCommitId();
      process.stderr.write(`  ✓ path=${path}\n`);
      process.stderr.write(`  ✓ component_key="${componentKey}" → component_id=${componentId}\n`);
      process.stderr.write(`  ✓ commit_id="${commitId}"\n`);
      process.stderr.write(`  ✓ Connection OK.\n`);
      return;
    } catch (err) {
      lastError = err;
      process.stderr.write(`  ✗ path=${path}: ${err.message}\n`);
    } finally {
      try {
        if (handle) await handle.close();
      } catch {
        // best-effort
      }
    }
  }
  throw lastError || new Error('All CQM paths failed');
}

async function main() {
  const args = parseArgs();
  const { selected, explicit } = selectFrameworks(args);
  banner(explicit ? `CQM smoke — ${selected[0].displayName}` : 'CQM smoke — per-framework');
  for (const fw of selected) {
    try {
      await smokeOne(fw);
    } catch (err) {
      process.stderr.write(`  ✗ ${fw.id}: ${err.message}\n`);
      process.exitCode = 1;
    }
  }
}

main().catch((err) => {
  process.stderr.write(`[cqm:smoke] FAILED: ${err.message}\n`);
  process.exit(1);
});
