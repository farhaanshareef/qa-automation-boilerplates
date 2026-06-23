#!/usr/bin/env node
/**
 * Run sonar-scanner from automation/backend using sonar-project.properties.
 * Loads SONAR_TOKEN and SONAR_HOST_URL from .env (never commit the token).
 *
 * Usage:
 *   npm run test:coverage
 *   npm run sonar:scan
 *
 * Or export vars manually:
 *   export SONAR_HOST_URL=http://localhost:9000
 *   export SONAR_TOKEN=<your-token>
 *   npm run sonar:scan
 */

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

require('../config/env.cjs');

const layerRoot = path.resolve(__dirname, '..');
const hostUrl = (process.env.SONAR_HOST_URL || 'http://localhost:9000').replace(/\/$/, '');
const token = (process.env.SONAR_TOKEN || '').trim();

if (!token) {
  console.error(
    '[Sonar] SONAR_TOKEN is not set. Add it to automation/backend/.env (see .env.example) ' +
      'or export SONAR_TOKEN before running.'
  );
  process.exit(1);
}

const propertiesFile = path.join(layerRoot, 'sonar-project.properties');
if (!fs.existsSync(propertiesFile)) {
  console.error(`[Sonar] Missing ${propertiesFile}`);
  process.exit(1);
}

const lcov = path.join(layerRoot, 'coverage', 'lcov.info');
if (!fs.existsSync(lcov)) {
  console.warn(
    `[Sonar] ${lcov} not found — run "npm run test:coverage" first for coverage in Sonar.`
  );
}

const scanner = process.env.SONAR_SCANNER_PATH || 'sonar-scanner';
const args = [
  `-Dproject.settings=${propertiesFile}`,
  `-Dsonar.host.url=${hostUrl}`,
  `-Dsonar.token=${token}`
];

console.log(`[Sonar] projectKey=backend-boilerplate host=${hostUrl} cwd=${layerRoot}`);

const result = spawnSync(scanner, args, {
  stdio: 'inherit',
  cwd: layerRoot,
  env: process.env
});

if (result.error) {
  console.error(`[Sonar] Failed to run "${scanner}": ${result.error.message}`);
  console.error('[Sonar] Install SonarScanner CLI: https://docs.sonarsource.com/sonarqube/latest/analyzing-source-code/scanners/sonarscanner/');
  process.exit(1);
}

process.exit(result.status === null ? 1 : result.status);
