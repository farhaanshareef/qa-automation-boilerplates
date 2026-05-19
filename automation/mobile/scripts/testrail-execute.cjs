'use strict';

// Thin wrapper around `integration/cli/execute.cjs --framework mobile`. The
// orchestrator runs import → create-run → wdio (android, iOS, or both —
// auto-detected by integration/cli/mobileTarget.cjs).
//
// Forward extra args verbatim, so:
//   npm run testrail:execute -- --target android
// becomes:
//   node integration/cli/execute.cjs --framework mobile --target android

const path = require('node:path');
const result = require('child_process').spawnSync(
  process.execPath,
  [path.resolve(__dirname, '..', '..', 'integration', 'cli', 'execute.cjs'), '--framework', 'mobile', ...process.argv.slice(2)],
  { stdio: 'inherit' }
);
process.exit(result.status === null ? 1 : result.status);
