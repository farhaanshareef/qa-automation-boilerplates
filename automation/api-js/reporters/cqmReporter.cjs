// Vitest 4.x CQM reporter — pushes results to the Sonar/CQM database via
// @test/integrations (private internal package installed from the VentureDive
// registry — see automation/api-js/.npmrc).
//
// Gating: this reporter is a no-op unless CQM_INTEGRATION=1 (or =true).

const fs = require('node:fs');
const path = require('node:path');
const { collectRecordsFromTestModules, pickTestModulesArg, toRecord } = require('./reporterUtils.cjs');

const DEFAULT_CQM_TIMEZONE = 'Asia/Karachi';
const DEFAULT_SSH_PORT = 22;
const FAILURE_REASON_HARD_LIMIT = 250;
const FAILURE_REASON_LINE_LIMIT = 2;
const STATUS_LOG_PATH = path.resolve(__dirname, '..', '..', 'reports', 'cqm-last-run.log');

function writeStatus(lines) {
  try {
    fs.mkdirSync(path.dirname(STATUS_LOG_PATH), { recursive: true });
    const header = `# CQM last run — ${new Date().toISOString()}\n`;
    fs.writeFileSync(STATUS_LOG_PATH, header + lines.join('\n') + '\n', 'utf8');
  } catch {
    /* status-log write is best-effort */
  }
}

function logBoth(buffer, line) {
  // Vitest captures console.log inside its own UI — write directly to stderr
  // so cmd / PowerShell flush the line immediately and it shows below the
  // test summary instead of being swallowed.
  process.stderr.write(`${line}\n`);
  buffer.push(line);
}

function cqmEnabled() {
  const normalised = String(process.env.CQM_INTEGRATION ?? '')
    .trim()
    .toLowerCase();
  return normalised === '1' || normalised === 'true' || normalised === 'yes';
}

function envValue(primary, secondary) {
  const primaryValue = process.env[primary];
  if (primaryValue && primaryValue.trim()) {
    return primaryValue.trim();
  }

  if (secondary) {
    const secondaryValue = process.env[secondary];
    if (secondaryValue && secondaryValue.trim()) {
      return secondaryValue.trim();
    }
  }

  return '';
}

function mustEnv(primary, secondary) {
  const value = envValue(primary, secondary);
  if (!value) {
    const fallback = secondary ? ` (or ${secondary})` : '';
    throw new Error(`Missing required env var: ${primary}${fallback}`);
  }
  return value;
}

function parsePort(value) {
  const port = Number(value);
  if (!Number.isFinite(port) || port <= 0) {
    return DEFAULT_SSH_PORT;
  }
  return port;
}

function resolveComponentKey() {
  const explicit = envValue('COMPONENT_KEY');
  if (explicit) {
    return explicit;
  }

  const apiComponentKey = envValue('COMPONENT_KEY_API');
  if (apiComponentKey) {
    return apiComponentKey;
  }

  return mustEnv('COMPONENT_KEY_UI');
}

function resolveCommitId(getGitCommitId) {
  const explicit = envValue('COMMIT_ID', 'CQM_COMMIT_ID');
  if (explicit) {
    return explicit;
  }

  return getGitCommitId();
}

function formatDateTime(date) {
  const timezone = envValue('CQM_TIMEZONE') || DEFAULT_CQM_TIMEZONE;
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  const parts = formatter.formatToParts(date);
  const map = {};

  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }

  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}:${map.second}`;
}

function cleanFailureReason(message) {
  const noAnsi = (message || '').replace(/\u001b\[.*?m/g, '');
  const lines = noAnsi.split('\n');
  const filtered = lines.filter((line) => /Expected|Received|Error|Timed out|expect/i.test(line));
  return (
    filtered.slice(0, FAILURE_REASON_LINE_LIMIT).join(' ').trim() ||
    noAnsi.slice(0, FAILURE_REASON_HARD_LIMIT)
  ).trim();
}

function formatScenarioTitle(record) {
  const base = record.fullTitle || record.title || '';
  return base.replace(/\s+@\S+/g, '').trim();
}

function loadDbConnectionModule() {
  const candidates = [
    '@test/integrations/src/integrations/db_connection',
    '@test/integrations/src/integrations/db_connection.js',
    '@test/integrations/lib/integrations/db_connection',
    '@test/integrations/lib/integrations/db_connection.js'
  ];
  const loadErrors = [];

  for (const id of candidates) {
    try {
      // eslint-disable-next-line global-require
      return require(id);
    } catch (error) {
      loadErrors.push(`${id}: ${error.message}`);
    }
  }

  throw new Error(
    `Could not load DB connection module from @test/integrations.\n${loadErrors.join('\n')}`
  );
}

class CqmReporter {
  constructor() {
    this.results = [];
    this.totalPassed = 0;
    this.totalFailed = 0;
    this.totalSkipped = 0;
    this.startTime = new Date();
  }

  onInit() {
    this.results = [];
    this.totalPassed = 0;
    this.totalFailed = 0;
    this.totalSkipped = 0;
    this.startTime = new Date();
  }

  onTestCaseResult(testCase) {
    if (!testCase) {
      return;
    }
    this.recordOne(toRecord(testCase));
  }

  async onTestRunEnd(...args) {
    const statusLines = [];
    const BANNER = '================ CQM REPORT ================';

    process.stderr.write(`\n${BANNER}\n`);

    if (!cqmEnabled()) {
      logBoth(statusLines, '[CqmReporter] DISABLED — CQM_INTEGRATION is not 1/true/yes; skipping CQM publish.');
      process.stderr.write(`${BANNER}\n\n`);
      writeStatus(statusLines);
      return;
    }

    logBoth(statusLines, '[CqmReporter] Starting CQM publish flow…');

    const testModules = pickTestModulesArg(args);

    if (testModules.length > 0) {
      this.results = [];
      this.totalPassed = 0;
      this.totalFailed = 0;
      this.totalSkipped = 0;
      for (const record of collectRecordsFromTestModules(testModules)) {
        this.recordOne(record);
      }
    }

    logBoth(
      statusLines,
      `[CqmReporter] Collected ${this.results.length} test(s) ` +
        `(passed=${this.totalPassed}, failed=${this.totalFailed}, skipped=${this.totalSkipped}).`
    );

    let db = null;
    try {
      const {
        setupDatabaseConnection,
        Insert_Records,
        Insert_Test_Execution_Records,
        getComponentIdByKey,
        getGitCommitId
      } = loadDbConnectionModule();

      const awsSecretName = mustEnv('AWS_SECRET_NAME', 'secret_name');
      const awsRegion = mustEnv('AWS_REGION', 'region');
      const awsAccessKeyId = mustEnv('AWS_ACCESS_KEY_ID', 'aws_access_key_id');
      const awsSecretAccessKey = mustEnv('AWS_SECRET_ACCESS_KEY', 'aws_secret_access_key');
      const awsSessionToken = envValue('AWS_SESSION_TOKEN', 'aws_session_token');
      const sshHost = mustEnv('SSH_HOST', 'sshHost');
      const sshPort = parsePort(envValue('SSH_PORT', 'sshPort') || String(DEFAULT_SSH_PORT));
      const sshUser = mustEnv('SSH_USER', 'sshUser');
      const sshKeyPath = mustEnv('SSH_KEY_PATH', 'sshKeyPath');

      logBoth(
        statusLines,
        `[CqmReporter] Env validated — region=${awsRegion}, ssh=${sshUser}@${sshHost}:${sshPort}, ` +
          `accessKeyPrefix=${awsAccessKeyId.slice(0, 4)}***, sessionToken=${awsSessionToken ? 'present' : 'absent'}.`
      );

      db = await setupDatabaseConnection(
        awsSecretName,
        awsRegion,
        awsAccessKeyId,
        awsSecretAccessKey,
        awsSessionToken,
        sshHost,
        sshPort,
        sshUser,
        sshKeyPath
      );

      if (!db) {
        throw new Error(
          'setupDatabaseConnection returned null/undefined — likely AWS Secrets Manager could not retrieve credentials. ' +
            'Check AWS keys / region / VPN.'
        );
      }

      logBoth(statusLines, '[CqmReporter] DB connection established.');

      const componentKey = resolveComponentKey();
      const componentId = await getComponentIdByKey(db, componentKey);
      const commitId = resolveCommitId(getGitCommitId);
      const executionStart = formatDateTime(this.startTime);
      const executionEnd = formatDateTime(new Date());
      const totalCases = this.totalPassed + this.totalFailed + this.totalSkipped;

      logBoth(
        statusLines,
        `[CqmReporter] Inserting automation_run for component=${componentKey} (id=${componentId}), commit=${commitId}.`
      );

      const automationRunId = await Insert_Records(
        db,
        componentId,
        commitId,
        totalCases,
        this.totalPassed,
        this.totalFailed,
        this.totalSkipped,
        executionStart,
        executionEnd,
        executionEnd
      );

      await Insert_Test_Execution_Records(db, this.results, automationRunId);
      logBoth(statusLines, `[CqmReporter] SUCCESS — Inserted automation_run=${automationRunId}, tests=${this.results.length}`);
    } catch (error) {
      const stack = error && error.stack ? error.stack : String(error);
      logBoth(statusLines, '[CqmReporter] FAILED — Failed to report to CQM DB:');
      process.stderr.write(`${stack}\n`);
      statusLines.push(stack);
    } finally {
      if (db && typeof db.end === 'function') {
        try {
          db.end();
        } catch {
          /* ignore */
        }
      }
      process.stderr.write(`${BANNER}\n\n`);
      writeStatus(statusLines);
    }
  }

  recordOne(record) {
    const isPassed = record.status === 'passed';
    const isSkipped = record.status === 'skipped';
    const isFailed = record.status === 'failed';
    const start = record.startedAt instanceof Date ? record.startedAt : new Date();
    const end = record.endedAt instanceof Date ? record.endedAt : new Date(start.getTime());
    let testCaseStatus;
    if (isPassed) {
      testCaseStatus = 'Passed';
    } else if (isSkipped) {
      testCaseStatus = 'Skipped';
    } else {
      testCaseStatus = 'Failed';
    }

    this.results.push({
      test_case_name: formatScenarioTitle(record),
      test_case_status: testCaseStatus,
      failure_reason: isFailed ? cleanFailureReason(record.errorMessage || 'Unknown error') : null,
      test_start_time: formatDateTime(start),
      test_end_time: formatDateTime(end),
      recorded_at: formatDateTime(new Date())
    });

    if (isPassed) {
      this.totalPassed += 1;
    } else if (isSkipped) {
      this.totalSkipped += 1;
    } else {
      this.totalFailed += 1;
    }
  }
}

module.exports = CqmReporter;
module.exports.default = CqmReporter;
