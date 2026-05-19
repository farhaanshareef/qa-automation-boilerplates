'use strict';

// Thin wrapper around `integration/cli/execute.cjs --framework orangehrm`. The
// orchestrator handles import → create-run → playwright test → reporter
// publish.

const path = require('node:path');
const result = require('child_process').spawnSync(
  process.execPath,
  [path.resolve(__dirname, '..', '..', 'integration', 'cli', 'execute.cjs'), '--framework', 'orangehrm', ...process.argv.slice(2)],
  { stdio: 'inherit' }
);
process.exit(result.status === null ? 1 : result.status);
