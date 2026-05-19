'use strict';

// Thin wrapper around `integration/cli/import.cjs --framework backend`. Lets
// `cd Backend-Automation && npm run testrail:import` keep working while the
// real logic lives in the hybrid core layer.

const path = require('node:path');
const result = require('child_process').spawnSync(
  process.execPath,
  [path.resolve(__dirname, '..', '..', 'integration', 'cli', 'import.cjs'), '--framework', 'backend', ...process.argv.slice(2)],
  { stdio: 'inherit' }
);
process.exit(result.status === null ? 1 : result.status);
