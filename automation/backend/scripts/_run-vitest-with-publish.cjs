'use strict';

// Runs Vitest with the JUnit-fallback TestRail publish step that the
// hybrid layer needs on Windows.
//
// This is the inner part of the legacy `testrail-execute.cjs` (which used to
// also chain testrail:import + testrail:create-run). Import + create-run now
// live in integration/cli/, and this script focuses on:
//
//   1. Drop any stale JUnit XML so the JUnit-based publish cannot read
//      results from an earlier run.
//   2. Normalise the cwd to UPPERCASE drive letter on Windows — Vitest 4 +
//      Vite path resolution breaks otherwise (see scripts/run-vitest.cjs
//      for the original commentary).
//   3. Run Vitest, capturing the JUnit XML at TESTRAIL_JUNIT_OUT.
//   4. Run scripts/_testrail-publish-from-junit.cjs which parses the XML
//      and POSTs results to the run already created in runContext.json.

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function normalizeWindowsDriveLetter(absolutePath) {
  if (process.platform !== 'win32') return absolutePath;
  if (/^[a-z]:[\\/]/.test(absolutePath)) {
    return absolutePath.charAt(0).toUpperCase() + absolutePath.slice(1);
  }
  return absolutePath;
}

function main() {
  const layerRoot = normalizeWindowsDriveLetter(path.resolve(__dirname, '..'));
  const junitOut = path.resolve(layerRoot, '..', 'reports', 'api-js-junit.xml');

  try {
    fs.unlinkSync(junitOut);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  fs.mkdirSync(path.dirname(junitOut), { recursive: true });

  const runStartedAtMs = Date.now();
  const env = {
    TESTRAIL_INTEGRATION: process.env.TESTRAIL_INTEGRATION || 'true',
    VITEST_TESTRAIL_PUBLISH: '1',
    TESTRAIL_JUNIT_OUT: junitOut,
    TESTRAIL_JUNIT_MIN_MTIME_MS: String(runStartedAtMs)
  };

  const vitestMjs = path.join(layerRoot, 'node_modules', 'vitest', 'vitest.mjs');
  if (!fs.existsSync(vitestMjs)) {
    throw new Error(`Vitest CLI missing at ${vitestMjs} — run 'npm install' in Backend-Automation.`);
  }

  const vitestArgs = [vitestMjs, 'run', '--outputFile.junit', junitOut];
  const filterGrep = process.env.HYBRID_TEST_FILTER_GREP;
  if (filterGrep) {
    vitestArgs.push('-t', filterGrep);
    process.stderr.write(`  Vitest test filter: ${filterGrep}\n`);
  }

  const vitestStatus = spawn(process.execPath, vitestArgs, env, layerRoot);
  const publishStatus = spawn(
    process.execPath,
    [path.join(__dirname, '_testrail-publish-from-junit.cjs'), '--from-execute'],
    env,
    layerRoot
  );

  if (publishStatus !== 0) {
    process.exit(publishStatus === null ? 1 : publishStatus);
  }
  process.exit(vitestStatus === 0 || vitestStatus === null ? 0 : vitestStatus);
}

function spawn(command, args, extraEnv, cwd) {
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    cwd: normalizeWindowsDriveLetter(cwd),
    env: { ...process.env, ...extraEnv }
  });
  if (result.signal) return 1;
  return result.status === null ? 1 : result.status;
}

main();
