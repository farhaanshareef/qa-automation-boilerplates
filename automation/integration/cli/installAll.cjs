#!/usr/bin/env node
'use strict';

// Installs dependencies for integration/ (private @test registry via integration/.npmrc) and
// every sub-framework.
//
//   npm run install:all
//   npm run install:all -- --framework be

const path = require('node:path');
const { parseArgs, selectFrameworks, banner, step, spawnIn } = require('./_cli.cjs');
const { workspaceRoot } = require('../frameworks.cjs');

function integrationNpmrcPath() {
  return path.join(workspaceRoot(), 'integration', '.npmrc');
}

function npmInstallEnv() {
  const npmrc = integrationNpmrcPath();
  return { NPM_CONFIG_USERCONFIG: npmrc };
}

async function main() {
  const args = parseArgs();
  const { selected, explicit } = selectFrameworks(args);
  const root = workspaceRoot();
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const installEnv = npmInstallEnv();

  banner(
    explicit
      ? `npm install — integration + ${selected[0].displayName}`
      : `npm install — integration + all frameworks (${selected.length})`
  );

  const integrationDir = path.join(root, 'integration');

  step(`npm install in integration/ (using integration/.npmrc for @test/integrations)`);
  const coreStatus = spawnIn(
    { rootAbs: integrationDir, root: 'integration', displayName: 'integration' },
    npm,
    ['install'],
    installEnv
  );
  if (coreStatus !== 0) {
    process.stderr.write('\nFailed: integration\n');
    process.exit(1);
  }

  const failures = [];
  for (const fw of selected) {
    step(`npm install in ${fw.root} (shared integration/.npmrc)`);
    const status = spawnIn(fw, npm, ['install'], installEnv);
    if (status !== 0) failures.push(fw.id);
  }
  if (failures.length > 0) {
    process.stderr.write(`\nFailed: ${failures.join(', ')}\n`);
    process.exit(1);
  }
  process.stderr.write('\nInstall completed (integration + frameworks).\n');
}

main().catch((err) => {
  process.stderr.write(`[install:all] FAILED: ${err.message}\n`);
  process.exit(1);
});
