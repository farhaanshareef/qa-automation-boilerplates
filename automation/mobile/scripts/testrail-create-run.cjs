'use strict';

// Thin wrapper around `integration/cli/createRun.cjs --framework mobile`.

const path = require('node:path');
const result = require('child_process').spawnSync(
  process.execPath,
  [path.resolve(__dirname, '..', '..', 'integration', 'cli', 'createRun.cjs'), '--framework', 'mobile', ...process.argv.slice(2)],
  { stdio: 'inherit' }
);
process.exit(result.status === null ? 1 : result.status);
