#!/usr/bin/env node
'use strict';

// `npm run testrail:execute` orchestrator — the headline command of the
// hybrid framework.
//
//   npm run testrail:execute                  # all 3 sub-frameworks together
//   npm run testrail:execute -- --framework be
//   npm run testrail:execute -- --framework mobile --target both
//
// Flow when running all together:
//   1. testrail:import   — sync each framework's testcases.md to TestRail
//   2. testrail:create-run — group by project id and create combined run(s);
//                            persist the same runContext to every member
//                            framework so their reporters publish into the
//                            same run
//   3. for each framework: spawn the framework's own runner with
//      TESTRAIL_INTEGRATION=true + CQM_INTEGRATION inherited from .env. The
//      runner-specific reporter posts results to the shared runContext at
//      the end of its run (via core/testrail/publishRecords.cjs +
//      core/cqm/publishRecords.cjs).
//
// Each step short-circuits on failure but always logs which step failed,
// so a CI run gets a clear status line even if one framework breaks.

const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { parseArgs, selectFrameworks, banner, step, spawnIn, asBoolEnv } = require('./_cli.cjs');
const { load, loadForFramework, asBool } = require('../env/envLoader.cjs');
const { resolveTarget, targetsForRun } = require('./mobileTarget.cjs');
const testFilter = require('../testFilter.cjs');

function runCli(scriptRelPath, extraArgs = []) {
  const cliEntry = path.join(__dirname, scriptRelPath);
  const result = spawnSync(process.execPath, [cliEntry, ...extraArgs], {
    stdio: 'inherit'
  });
  if (result.status !== 0) {
    process.exit(result.status === null ? 1 : result.status);
  }
}

function testRailSpawnEnv(extra = {}) {
  const env = { TESTRAIL_INTEGRATION: 'true', ...extra };
  if (process.env.CQM_INTEGRATION !== undefined) {
    env.CQM_INTEGRATION = process.env.CQM_INTEGRATION;
  }
  for (const key of [
    'TESTRAIL_CUSTOM_QANAME',
    'TESTRAIL_CUSTOM_EXECUTIONERNAME',
    'HEADLESS',
    'MOBILE_TARGET'
  ]) {
    if (process.env[key] !== undefined && process.env[key] !== '') {
      env[key] = process.env[key];
    }
  }
  return env;
}

function runFramework(framework, { target, filter } = {}) {
  loadForFramework(framework);

  if (filter && filter.enabled) {
    const ids = filter.idsForFramework(framework);
    if (ids.length === 0) {
      process.stderr.write(
        `  ⊘ ${framework.id} skipped — no matching test case IDs in filter for this framework.\n`
      );
      return 0;
    }
  }

  let filterEnv = {};
  if (filter && filter.enabled) {
    const subset = filter.idsForFramework(framework);
    if (subset.length > 0) {
      filterEnv = {
        HYBRID_TEST_FILTER_ENABLED: 'true',
        HYBRID_TEST_FILTER_IDS: subset.join(','),
        HYBRID_TEST_FILTER_GREP: filter.grepPatternFor(framework)
      };
    }
  }
  const env = testRailSpawnEnv(filterEnv);

  if (framework.runner === 'vitest') {
    return spawnVitest(framework, env);
  }
  if (framework.runner === 'playwright') {
    return spawnPlaywright(framework, env);
  }
  if (framework.runner === 'wdio') {
    return spawnWdio(framework, env, target, filter);
  }
  throw new Error(`Unknown runner "${framework.runner}" for ${framework.id}.`);
}

function spawnVitest(framework, env) {
  // Calls Backend's `_run-vitest-with-publish.cjs` which handles the Windows
  // drive-letter normalization and the JUnit-fallback TestRail publish. Note
  // we intentionally do NOT call `scripts/testrail-execute.cjs` here — that
  // file is a thin wrapper that points BACK to this orchestrator, so calling
  // it would recurse forever.
  return spawnIn(
    framework,
    process.execPath,
    ['scripts/_run-vitest-with-publish.cjs'],
    env
  );
}

function spawnPlaywright(framework, env) {
  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const args = ['playwright', 'test'];
  if (env.HYBRID_TEST_FILTER_GREP) {
    args.push(`--grep=${env.HYBRID_TEST_FILTER_GREP}`);
    process.stderr.write(`  Playwright grep: ${env.HYBRID_TEST_FILTER_GREP}\n`);
  }
  return spawnIn(framework, npx, args, env);
}

function spawnWdio(framework, env, explicitTarget, filter) {
  let target = resolveTarget(explicitTarget);
  if (filter && filter.enabled) {
    const subset = filter.idsForFramework(framework);
    const narrowed = testFilter.mobileTargetForIds(subset);
    if (narrowed) {
      target = narrowed;
      if (!explicitTarget || String(explicitTarget).toLowerCase() === 'auto') {
        process.stderr.write(`  Mobile filter — target narrowed to ${target}\n`);
      }
    }
  }
  const targets = targetsForRun(target);
  process.stderr.write(`  Mobile target: ${target} → running ${targets.join(' + ')}\n`);

  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  let lastStatus = 0;
  for (const platform of targets) {
    const configFile = framework.mobileTargets[platform] && framework.mobileTargets[platform].config;
    if (!configFile) {
      process.stderr.write(`  Skipping ${platform}: no config registered for it.\n`);
      continue;
    }
    process.stderr.write(`  ▸ wdio run ${configFile}\n`);
    const status = spawnIn(framework, npx, ['wdio', 'run', configFile], env);
    if (status !== 0) {
      process.stderr.write(`  ✗ ${platform} exited with status ${status}.\n`);
      lastStatus = status;
    }
  }
  return lastStatus;
}

async function main() {
  load();
  const args = parseArgs();
  const { selected, explicit } = selectFrameworks(args);
  const skipPublish = Boolean(args.flags['no-publish']);
  const skipImport = Boolean(args.flags['no-import']);
  const skipCreateRun = Boolean(args.flags['no-create-run']);
  const target = args.flags.target;

  let filterOverrides;
  if (args.flags['test-filter'] === true) filterOverrides = { enabled: true };
  else if (args.flags['test-filter'] === false) filterOverrides = { enabled: false };

  const filter = testFilter.resolve(filterOverrides);
  if (filter.enabled) {
    filter.logSummary();
  }

  banner(
    explicit
      ? `TestRail execute — ${selected[0].displayName}`
      : `TestRail execute — all frameworks (${selected.length}) hybrid run`
  );

  if (!skipPublish && !skipImport) {
    step('Step 1/3 — testrail:import');
    const importArgs = explicit ? ['--framework', selected[0].id] : [];
    runCli('import.cjs', importArgs);
  }

  if (!skipPublish && !skipCreateRun) {
    step('Step 2/3 — testrail:create-run (grouped by project_id)');
    const createArgs = explicit ? ['--framework', selected[0].id] : [];
    if (filter.enabled) createArgs.push('--test-filter');
    else if (args.flags['test-filter'] === false) createArgs.push('--no-test-filter');
    runCli('createRun.cjs', createArgs);
  }

  step(`Step 3/3 — execute ${selected.length} framework(s)`);
  const failures = [];
  for (const fw of selected) {
    process.stderr.write(`\n────── ${fw.displayName} ──────\n`);
    let status;
    try {
      status = runFramework(fw, { target, filter });
    } catch (err) {
      process.stderr.write(`  ✗ ${fw.id}: ${err.message}\n`);
      failures.push(fw.id);
      continue;
    }
    if (status !== 0) {
      failures.push(fw.id);
      process.stderr.write(`  ✗ ${fw.id} exited with status ${status}.\n`);
    } else {
      process.stderr.write(`  ✓ ${fw.id} finished cleanly.\n`);
    }
  }

  banner(
    failures.length === 0
      ? `All ${selected.length} framework(s) finished cleanly.`
      : `Done with ${failures.length} failure(s): ${failures.join(', ')}`
  );
  process.exit(failures.length === 0 ? 0 : 1);
}

main().catch((err) => {
  process.stderr.write(`[testrail:execute] FAILED: ${err.message}\n`);
  process.exit(1);
});
