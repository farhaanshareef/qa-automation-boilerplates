'use strict';

// Thin wrapper around `integration/cli/execute.cjs --framework backend`. The
// orchestrator does import → create-run → run vitest (via _run-vitest-with-publish.cjs)
// → JUnit-fallback publish.

const path = require('node:path');
const result = require('child_process').spawnSync(
  process.execPath,
  [path.resolve(__dirname, '..', '..', 'integration', 'cli', 'execute.cjs'), '--framework', 'backend', ...process.argv.slice(2)],
  { stdio: 'inherit' }
);
process.exit(result.status === null ? 1 : result.status);
