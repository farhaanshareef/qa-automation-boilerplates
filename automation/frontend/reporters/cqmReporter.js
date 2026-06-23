const DEFAULT_CQM_TIMEZONE = 'Asia/Karachi';

function cqmEnabled() {
  const value = process.env.CQM_INTEGRATION;
  return value === '1' || value === 'true';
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
    return 22;
  }
  return port;
}

function resolveComponentKey() {
  const explicit = envValue('COMPONENT_KEY');
  if (explicit) {
    return explicit;
  }

  const uiComponentKey = envValue('COMPONENT_KEY_UI');
  if (uiComponentKey) {
    return uiComponentKey;
  }

  return mustEnv('COMPONENT_KEY_API');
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
  const noAnsi = message.replace(/\u001b\[.*?m/g, '');
  const lines = noAnsi.split('\n');
  const filtered = lines.filter((line) => /Expected|Received|Error|Timed out|expect/i.test(line));
  return (filtered.slice(0, 2).join(' ').trim() || noAnsi.slice(0, 250)).trim();
}

function formatScenarioTitle(test) {
  return test.title.replace(/\s+@\S+/g, '').trim();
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
      return require(id);
    } catch (error) {
      loadErrors.push(`${id}: ${error.message}`);
    }
  }

  throw new Error(`Could not load DB connection module from @test/integrations.\n${loadErrors.join('\n')}`);
}

class CqmReporter {
  constructor() {
    this.results = [];
    this.totalPassed = 0;
    this.totalFailed = 0;
    this.totalSkipped = 0;
    this.startTime = new Date();
  }

  onBegin() {
    this.results = [];
    this.totalPassed = 0;
    this.totalFailed = 0;
    this.totalSkipped = 0;
    this.startTime = new Date();
  }

  onTestEnd(test, result) {
    const start = new Date(result.startTime);
    const end = new Date(start.getTime() + result.duration);
    const isPassed = result.status === 'passed';
    const isFailed = result.status === 'failed' || result.status === 'timedOut';
    const isSkipped = result.status === 'skipped' || result.status === 'interrupted';
    const errorMessage = result.errors?.[0]?.message || '';

    this.results.push({
      test_case_name: formatScenarioTitle(test),
      test_case_status: isPassed ? 'Passed' : isSkipped ? 'Skipped' : 'Failed',
      failure_reason: isFailed ? cleanFailureReason(errorMessage || 'Unknown error') : null,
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

  async onEnd() {
    if (!cqmEnabled()) {
      return;
    }

    try {
      const {
        setupDatabaseConnection,
        Insert_Records,
        Insert_Test_Execution_Records,
        getComponentIdByKey,
        getGitCommitId
      } = loadDbConnectionModule();

      const db = await setupDatabaseConnection(
        mustEnv('AWS_SECRET_NAME', 'secret_name'),
        mustEnv('AWS_REGION', 'region'),
        mustEnv('AWS_ACCESS_KEY_ID', 'AccessKey'),
        mustEnv('AWS_SECRET_ACCESS_KEY', 'SecretAccessKey'),
        envValue('AWS_SESSION_TOKEN', 'SessionToken'),
        mustEnv('SSH_HOST', 'sshHost'),
        parsePort(envValue('SSH_PORT', 'sshPort') || '22'),
        mustEnv('SSH_USER', 'sshUser'),
        mustEnv('SSH_KEY_PATH', 'sshKeyPath')
      );

      const componentKey = resolveComponentKey();
      const componentId = await getComponentIdByKey(db, componentKey);
      const commitId = resolveCommitId(getGitCommitId);
      const executionStart = formatDateTime(this.startTime);
      const executionEnd = formatDateTime(new Date());
      const totalCases = this.totalPassed + this.totalFailed + this.totalSkipped;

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
      console.log(`[CqmReporter] Inserted automation_run=${automationRunId}, tests=${this.results.length}`);
    } catch (error) {
      console.error('[CqmReporter] Failed to report to CQM DB:', error);
    }
  }
}

module.exports = CqmReporter;
