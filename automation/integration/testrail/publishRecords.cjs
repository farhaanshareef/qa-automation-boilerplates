'use strict';

// End-of-run publish helper used by every runner-specific TestRail reporter
// (Vitest / Playwright / WDIO). Takes the canonical TestRecord[] (see
// core/reporters/records.cjs), looks each TC-id up in caseMapping.json, and
// posts results to runContext.runId.
//
// IMPORTANT semantics:
//   - SKIPPED rows are NOT posted. TestRail status_id 3 ("Untested") is the
//     run's initial state and /add_results_for_cases rejects it — skipped
//     cases stay Untested in the run, which is the correct semantics.
//   - "rate_limited" status is treated as Failed (status_id 5) with a
//     dedicated comment.

const TestRailClient = require('./client.cjs');
const MappingStore = require('./mappingStore.cjs');
const ResultPublisher = require('./resultPublisher.cjs');
const RunCreator = require('./runCreator.cjs');
const config = require('./config.cjs');
const { asBool, trimmed } = require('../env/envLoader.cjs');
const { extractAutomationIds } = require('../reporters/records.cjs');

const STATUS_PASSED = 1;
const STATUS_FAILED = 5;
const SKIPPED_STATUSES = new Set(['skipped', 'pending', 'skip', 'todo', 'only']);

async function publishRecords({ framework, records, log = silentLog() }) {
  if (!framework) throw new Error('publishRecords: framework registry entry is required');

  const cfg = config.load(framework);
  if (!config.hasRequired(cfg)) {
    return { published: 0, skippedReason: `missing ${config.describeMissing(cfg).join('/')}` };
  }

  if (!Array.isArray(records) || records.length === 0) {
    return { published: 0, skippedReason: 'no test result rows to publish' };
  }

  const executed = records.filter((row) => !SKIPPED_STATUSES.has(String(row.status)));
  const skippedCount = records.length - executed.length;
  if (skippedCount > 0) {
    log.info(
      `Filtered ${skippedCount} skipped record(s) — TestRail rejects status_id 3 (Untested); ` +
        'those cases will remain Untested in the run.'
    );
  }
  if (executed.length === 0) {
    return { published: 0, skippedReason: 'all records were skipped' };
  }

  const mappingStore = new MappingStore(cfg.mappingFile, cfg.runContextFile);
  const mapping = mappingStore.loadMapping();
  let runContext = mappingStore.loadRunContext();

  const resultsByCaseId = new Map();
  const tcIdRegex = framework.tcIdRegexCompiled || /[A-Z]+-[A-Z]+-\d+/g;
  let unmapped = 0;

  for (const record of executed) {
    const titleSource = record.fullTitle || record.title || '';
    const tcIds = extractAutomationIds(titleSource, tcIdRegex);
    if (tcIds.length === 0) continue;

    for (const tcId of tcIds) {
      const caseId = mapping[tcId];
      if (!caseId) {
        unmapped += 1;
        log.warn(`No mapping for ${tcId} — skipping. Run testrail:import to refresh.`);
        continue;
      }
      resultsByCaseId.set(caseId, toResultRow(record, tcId, caseId, cfg));
    }
  }

  if (resultsByCaseId.size === 0) {
    return {
      published: 0,
      skippedReason: `no mapped TC-ids in titles (unmapped=${unmapped}); check caseMapping.json`
    };
  }

  const client = new TestRailClient({
    url: cfg.url,
    username: cfg.username,
    password: cfg.password
  });

  // Lazy run creation — if no upstream `testrail:create-run` ran (the new
  // default), create a TestRail run on the fly containing exactly the cases
  // that actually executed in this suite. The runContext is persisted so a
  // re-publish (rare) finds the same run.
  if (!runContext.runId) {
    const caseIdsToInclude = [...resultsByCaseId.keys()];
    const runCreator = new RunCreator({
      client,
      projectId: cfg.projectId,
      mappingStore,
      runName: cfg.runName,
      environment: cfg.environment,
      baseUrl: cfg.url
    });
    runContext = await runCreator.createRun(caseIdsToInclude, { label: framework.id });
    log.info(
      `Created TestRail run ${runContext.runId} (${caseIdsToInclude.length} case(s))` +
        (runContext.runUrl ? ` — ${runContext.runUrl}` : '')
    );
  }

  const publisher = new ResultPublisher({ client, runId: runContext.runId });
  await publisher.publish([...resultsByCaseId.values()]);

  return { published: resultsByCaseId.size, runId: runContext.runId };
}

function toResultRow(record, tcId, caseId, cfg) {
  const result = {
    case_id: caseId,
    status_id: statusIdFor(record.status),
    comment: buildComment(record, tcId),
    elapsed: elapsedFor(record.durationMs ?? record.duration ?? 0)
  };
  if (cfg.customExecutionernameId !== undefined) {
    result.custom_executionername = cfg.customExecutionernameId;
  }
  return result;
}

function statusIdFor(status) {
  if (status === 'passed' || status === 'pass') return STATUS_PASSED;
  return STATUS_FAILED;
}

function elapsedFor(durationMs) {
  return `${Math.max(1, Math.ceil(Number(durationMs) / 1000))}s`;
}

function buildComment(record, automationId) {
  const isPass = record.status === 'passed' || record.status === 'pass';
  const lines = [];
  if (isPass) {
    lines.push('Automated test passed.');
  } else if (record.status === 'rate_limited') {
    lines.push('Automated test failed: upstream rate/quota limit (e.g. HTTP 429).');
  } else {
    lines.push(`Automated test ${record.status || 'failed'}.`);
  }
  lines.push('');
  lines.push(`Automation Case ID: ${automationId}`);
  lines.push(`Test: ${record.fullTitle || record.title || ''}`);
  if (record.filePath) lines.push(`File: ${record.filePath}`);
  if (record.failedStepTitle) lines.push(`Failed Step: ${record.failedStepTitle}`);
  if (record.stepLog) {
    lines.push('');
    lines.push(record.stepLog);
  }
  if (!isPass && record.errorMessage) {
    lines.push('');
    lines.push('Error:');
    lines.push(record.errorMessage);
  }
  if (record.attachmentsLog) {
    lines.push('');
    lines.push(record.attachmentsLog);
  }
  return lines.join('\n');
}

function shouldPublishFromEnv() {
  return asBool(process.env.TESTRAIL_INTEGRATION) || asBool(process.env.VITEST_TESTRAIL_PUBLISH);
}

function silentLog() {
  return {
    info: () => {},
    warn: (msg) => process.stderr.write(`[TestRail] ${msg}\n`)
  };
}

module.exports = { publishRecords, shouldPublishFromEnv, buildComment, statusIdFor };
