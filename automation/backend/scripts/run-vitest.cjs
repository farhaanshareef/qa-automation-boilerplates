// Tiny launcher for `npm test` / `npm run test:coverage`.
//
// Normalizes the cwd to use an UPPERCASE drive letter on Windows before
// spawning Vitest. This works around a Vitest 4 + Vite path-resolution bug
// where a lowercase drive letter in the cwd (`c:\...`, as preserved by
// cmd.exe) causes every `describe()` to throw
// `TypeError: Cannot read properties of undefined (reading 'config')` at
// suite load and 0 tests execute. PowerShell auto-normalizes; cmd.exe does
// not. Doing this from a parent process — before Node loads Vitest — is the
// only reliable fix; `process.chdir()` from inside `vitest.config.js` runs
// after Vitest has already memoized lowercase paths internally.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function normalizeWindowsDriveLetter(absolutePath) {
  if (process.platform !== 'win32') {
    return absolutePath;
  }
  if (/^[a-z]:[\\/]/.test(absolutePath)) {
    return absolutePath.charAt(0).toUpperCase() + absolutePath.slice(1);
  }
  return absolutePath;
}

const layerRoot = normalizeWindowsDriveLetter(path.resolve(__dirname, '..'));
const vitestMjs = path.join(layerRoot, 'node_modules', 'vitest', 'vitest.mjs');

if (!fs.existsSync(vitestMjs)) {
  throw new Error(`Vitest CLI missing at ${vitestMjs} — run 'npm install' in automation/backend`);
}

const forwardedArgs = process.argv.slice(2);
const result = spawnSync(process.execPath, [vitestMjs, 'run', ...forwardedArgs], {
  stdio: 'inherit',
  cwd: layerRoot,
  env: process.env
});

if (result.signal) {
  process.exit(1);
}

process.exit(result.status === null ? 1 : result.status);
