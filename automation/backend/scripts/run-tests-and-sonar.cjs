#!/usr/bin/env node
/**
 * Run all Vitest tests (with coverage), SonarScanner, and write artifacts under report/.
 *
 * Usage:
 *   npm run report:all
 *
 * Outputs (automation/backend/report/):
 *   backend-junit.xml       — Vitest JUnit
 *   backend-report.html     — HTML evidence report
 *   backend-html/index.html — duplicate HTML entry
 *   backend-evidence/*.json — per-test HTTP evidence
 *   coverage/               — copy of Vitest lcov HTML + lcov.info
 *   sonar-summary.md        — SonarQube metrics + dashboard link
 *   last_run.json           — machine-readable run summary
 *   sonar-task.txt          — scanner CE task metadata
 */

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

require('../config/env.cjs');

const {
  LAYER_ROOT,
  REPORTS_ROOT,
  ensureReportRoot,
  sonarSummaryPath,
  lastRunPath,
  coverageReportDir
} = require('../config/reportPaths.cjs');

const hostUrl = (process.env.SONAR_HOST_URL || 'http://localhost:9000').replace(/\/$/, '');
const token = (process.env.SONAR_TOKEN || '').trim();
const projectKey = 'backend-boilerplate';

function runStep(label, command, args, options = {}) {
  console.log(`\n[report:all] === ${label} ===`);
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    cwd: LAYER_ROOT,
    env: process.env,
    ...options
  });
  if (result.error) {
    throw new Error(`${label} failed: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${label} exited with code ${result.status}`);
  }
}

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) {
    return false;
  }
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(from, to);
    } else {
      fs.copyFileSync(from, to);
    }
  }
  return true;
}

function copyCoverageArtifacts() {
  const dest = coverageReportDir();
  const lcovInfo = path.join(LAYER_ROOT, 'coverage', 'lcov.info');
  const lcovHtml = path.join(LAYER_ROOT, 'coverage', 'lcov-report');

  if (fs.existsSync(lcovInfo)) {
    fs.copyFileSync(lcovInfo, path.join(dest, 'lcov.info'));
  }
  copyDirRecursive(lcovHtml, path.join(dest, 'lcov-report'));
  return dest;
}

function parseJUnitSummary(junitPath) {
  if (!fs.existsSync(junitPath)) {
    return { total: 0, passed: 0, failed: 0, skipped: 0 };
  }
  const xml = fs.readFileSync(junitPath, 'utf8');
  const suites = [...xml.matchAll(/<testsuite[^>]*tests="(\d+)"[^>]*failures="(\d+)"[^>]*skipped="(\d+)"/g)];
  let total = 0;
  let failed = 0;
  let skipped = 0;
  for (const match of suites) {
    total += Number(match[1]);
    failed += Number(match[2]);
    skipped += Number(match[3]);
  }
  return { total, passed: Math.max(0, total - failed - skipped), failed, skipped };
}

async function fetchJson(url) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const response = await fetch(url, { headers });
  if (!response.ok) {
    return null;
  }
  return response.json();
}

async function waitForCeTask(taskId, timeoutMs = 120000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const data = await fetchJson(`${hostUrl}/api/ce/task?id=${encodeURIComponent(taskId)}`);
    const status = data?.task?.status;
    if (status === 'SUCCESS' || status === 'FAILED' || status === 'CANCELED') {
      return data.task;
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  return { status: 'TIMEOUT', errorMessage: `CE task ${taskId} did not finish within ${timeoutMs}ms` };
}

async function fetchSonarMeasures() {
  const metricKeys = [
    'coverage',
    'line_coverage',
    'bugs',
    'vulnerabilities',
    'code_smells',
    'security_hotspots',
    'duplicated_lines_density',
    'alert_status',
    'security_rating',
    'reliability_rating',
    'sqale_rating'
  ].join(',');

  const data = await fetchJson(
    `${hostUrl}/api/measures/component?component=${encodeURIComponent(projectKey)}&metricKeys=${metricKeys}`
  );
  if (!data?.component?.measures) {
    return {};
  }
  const out = {};
  for (const measure of data.component.measures) {
    out[measure.metric] = measure.value;
  }
  return out;
}

function buildSonarMarkdown({ measures, ceTask, dashboardUrl }) {
  const lines = [
    '# SonarQube Report — Backend API Boilerplate',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    `Dashboard: ${dashboardUrl}`,
    '',
    '## Analysis task',
    '',
    `- Status: **${ceTask?.status ?? 'unknown'}**`,
    ceTask?.errorMessage ? `- Error: ${ceTask.errorMessage}` : null,
    ceTask?.executedAt ? `- Executed at: ${ceTask.executedAt}` : null,
    '',
    '## Measures',
    ''
  ].filter(Boolean);

  const labels = {
    coverage: 'Coverage',
    line_coverage: 'Line coverage',
    bugs: 'Bugs',
    vulnerabilities: 'Vulnerabilities',
    code_smells: 'Code smells',
    security_hotspots: 'Security hotspots',
    duplicated_lines_density: 'Duplications (%)',
    alert_status: 'Quality gate',
    security_rating: 'Security rating',
    reliability_rating: 'Reliability rating',
    sqale_rating: 'Maintainability rating'
  };

  for (const [key, label] of Object.entries(labels)) {
    if (measures[key] !== undefined) {
      lines.push(`- **${label}:** ${measures[key]}`);
    }
  }

  lines.push('', '## Local artifacts', '', `- Report folder: \`${REPORTS_ROOT}\``);
  lines.push(`- Coverage HTML: \`report/coverage/lcov-report/index.html\``);
  lines.push(`- Test HTML: \`report/backend-report.html\``);
  lines.push(`- JUnit: \`report/backend-junit.xml\``);
  return `${lines.join('\n')}\n`;
}

async function collectSonarReport() {
  const taskFile = path.join(LAYER_ROOT, '.scannerwork', 'report-task.txt');
  let ceTaskId = '';
  let dashboardUrl = `${hostUrl}/dashboard?id=${projectKey}`;

  if (fs.existsSync(taskFile)) {
    const raw = fs.readFileSync(taskFile, 'utf8');
    fs.copyFileSync(taskFile, path.join(REPORTS_ROOT, 'sonar-task.txt'));
    for (const line of raw.split('\n')) {
      const eq = line.indexOf('=');
      if (eq === -1) {
        continue;
      }
      const key = line.slice(0, eq).trim();
      const value = line.slice(eq + 1).trim();
      if (key === 'ceTaskId') {
        ceTaskId = value;
      }
      if (key === 'dashboardUrl') {
        dashboardUrl = value || dashboardUrl;
      }
    }
  }

  let ceTask = null;
  if (ceTaskId) {
    ceTask = await waitForCeTask(ceTaskId);
  }

  const measures = await fetchSonarMeasures();
  const markdown = buildSonarMarkdown({ measures, ceTask, dashboardUrl });
  fs.writeFileSync(sonarSummaryPath(), markdown, 'utf8');
  return { ceTask, measures, dashboardUrl };
}

async function main() {
  ensureReportRoot();
  const startedAt = new Date().toISOString();

  runStep('Vitest (all tests + coverage)', process.execPath, [
    path.join(LAYER_ROOT, 'scripts', 'run-vitest.cjs'),
    '--coverage'
  ]);

  const junitPath = path.join(REPORTS_ROOT, 'backend-junit.xml');
  const testSummary = parseJUnitSummary(junitPath);
  const coverageDest = copyCoverageArtifacts();

  if (!token) {
    console.warn('[report:all] SONAR_TOKEN not set — skipping SonarScanner (test reports still written).');
  } else {
    runStep('SonarScanner', process.env.SONAR_SCANNER_PATH || 'sonar-scanner', [
      `-Dproject.settings=${path.join(LAYER_ROOT, 'sonar-project.properties')}`,
      `-Dsonar.host.url=${hostUrl}`,
      `-Dsonar.token=${token}`
    ]);
  }

  const sonar = token ? await collectSonarReport() : { ceTask: null, measures: {}, dashboardUrl: null };

  const lastRun = {
    startedAt,
    finishedAt: new Date().toISOString(),
    reportDir: REPORTS_ROOT,
    tests: testSummary,
    coverageDir: coverageDest,
    sonar: {
      hostUrl,
      projectKey,
      dashboardUrl: sonar.dashboardUrl,
      ceTaskStatus: sonar.ceTask?.status ?? (token ? 'unknown' : 'skipped'),
      ceTaskError: sonar.ceTask?.errorMessage ?? null,
      measures: sonar.measures
    },
    artifacts: {
      junit: junitPath,
      html: path.join(REPORTS_ROOT, 'backend-report.html'),
      coverage: path.join(coverageDest, 'lcov-report', 'index.html'),
      sonarSummary: sonarSummaryPath()
    }
  };

  fs.writeFileSync(lastRunPath(), JSON.stringify(lastRun, null, 2), 'utf8');

  console.log('\n[report:all] Done. Reports written to:');
  console.log(`  ${REPORTS_ROOT}`);
  console.log(`  - backend-report.html`);
  console.log(`  - backend-junit.xml`);
  console.log(`  - coverage/lcov-report/index.html`);
  if (token) {
    console.log(`  - sonar-summary.md`);
  }
  console.log(`  - last_run.json`);

  if (sonar.ceTask?.status === 'FAILED') {
    console.warn(`\n[report:all] Sonar CE task FAILED: ${sonar.ceTask.errorMessage}`);
    console.warn('[report:all] Test reports were still generated locally.');
    process.exit(2);
  }
}

main().catch((err) => {
  console.error(`[report:all] ${err.message}`);
  process.exit(1);
});
