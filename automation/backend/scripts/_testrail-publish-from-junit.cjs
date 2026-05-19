'use strict';

// JUnit-based TestRail publish helper. Vitest 4 + Windows can lose per-test
// events on the main reporter instance, so after Vitest exits we parse the
// JUnit XML it produced and post the results via integration/testrail/publishRecords.
//
// Invoked at the end of scripts/_run-vitest-with-publish.cjs. Standalone use
// is supported too: `node scripts/_testrail-publish-from-junit.cjs --from-execute`.

const path = require('node:path');
const fs = require('node:fs');
const { byId } = require('../../integration/frameworks.cjs');
const { loadForFramework } = require('../../integration/env/envLoader.cjs');
const { publishRecords, shouldPublishFromEnv } = require('../../integration/testrail/publishRecords.cjs');
const junitParser = require('../../integration/testrail/junitParser.cjs');

const framework = byId('backend');
loadForFramework(framework);

const forceFromExecute = process.argv.includes('--from-execute');

function resolveJUnitPath() {
  const fromEnv = process.env.TESTRAIL_JUNIT_OUT;
  if (fromEnv && String(fromEnv).trim()) return path.resolve(String(fromEnv).trim());
  return path.resolve(framework.rootAbs, '..', 'reports', 'api-js-junit.xml');
}

async function main() {
  if (!forceFromExecute && !shouldPublishFromEnv()) {
    return;
  }
  const junitPath = resolveJUnitPath();
  if (!fs.existsSync(junitPath)) {
    process.stderr.write(`[TestRail] JUnit file missing at ${junitPath}; nothing to publish.\n`);
    return;
  }

  const minMtimeMs = Number(process.env.TESTRAIL_JUNIT_MIN_MTIME_MS) || undefined;
  const records = await junitParser.readWithRetry(junitPath, { minMtimeMs });
  if (records.length === 0) {
    process.stderr.write(
      `[TestRail] JUnit at ${junitPath} had no parsable <testcase> rows after waiting — publish skipped.\n`
    );
    return;
  }

  const breakdown = records.reduce((acc, r) => {
    acc[r.status] = (acc[r.status] || 0) + 1;
    return acc;
  }, {});
  process.stderr.write(
    `[TestRail] JUnit source ${junitPath} — ${records.length} testcase(s), counts: ${JSON.stringify(breakdown)}\n`
  );

  try {
    const outcome = await publishRecords({ framework, records });
    if (outcome.published > 0) {
      process.stderr.write(
        `[TestRail] Published ${outcome.published} result(s) to run ${outcome.runId} (from JUnit).\n`
      );
    } else if (outcome.skippedReason) {
      process.stderr.write(`[TestRail] JUnit fallback did not publish: ${outcome.skippedReason}\n`);
    }
  } catch (error) {
    process.stderr.write(`[TestRail] JUnit fallback publish failed: ${error.message}\n`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  process.stderr.write(`[TestRail] JUnit publish script failed: ${error.message}\n`);
  process.exit(1);
});
