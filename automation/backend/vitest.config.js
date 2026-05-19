import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { defineConfig } from 'vitest/config';

// NOTE: Vitest 4 + Vite path resolution on Windows fails when the cwd has a
// lowercase drive letter (`c:\...`) while `import.meta.url` produces uppercase
// — every `describe()` throws `TypeError: Cannot read properties of undefined
// (reading 'config')`. cmd.exe preserves whatever case was typed; PowerShell
// auto-normalizes. Fix lives in `scripts/run-vitest.cjs` (npm test) and
// `scripts/testrail-execute.cjs`, which normalize the cwd before spawning
// Vitest. Calling `process.chdir()` from this file is too late — Vitest has
// already memoized lowercase paths by then.

const layerRoot = path.dirname(fileURLToPath(import.meta.url));
const defaultJunitAbs = path.resolve(layerRoot, '../reports/api-js-junit.xml');

// Load .env before reading CQM_INTEGRATION / TESTRAIL_JUNIT_OUT — same order as
// src/settings.js (tests import settings later; config runs first).
const envSearchPaths = [
  path.resolve(layerRoot, '.env'),
  path.resolve(layerRoot, '.env.local'),
  path.resolve(layerRoot, '..', 'shared', 'config', '.env'),
  path.resolve(layerRoot, '..', '..', '.env')
];
for (const envPath of envSearchPaths) {
  if (existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

// Always load the CqmReporter — it self-gates on CQM_INTEGRATION at runtime
// and emits a clear "DISABLED" / "STARTING" line so you can always tell
// whether CQM ran. Conditional registration was hiding the reporter when
// CQM_INTEGRATION wasn't set at vitest config-load time.
const reporters = [
  'default',
  'junit',
  './reporters/testrailReporter.cjs',
  './reporters/cqmReporter.cjs'
];

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.js'],
    reporters,
    outputFile: {
      junit: process.env.TESTRAIL_JUNIT_OUT || defaultJunitAbs
    },
    testTimeout: 20000,
    coverage: {
      reporter: ['text', 'lcov'],
      reportsDirectory: 'coverage',
      include: ['src/**/*.js'],
      exclude: ['src/schemas/**']
    }
  }
});
