#!/usr/bin/env node
'use strict';

// `npm run testrail:create-run` orchestrator.
//
// Strategy: group selected frameworks by TestRail project id. For each
// group, create ONE combined run containing the union of mapped case ids;
// write the same runContext to every member framework's runContext.json so
// each reporter publishes to the SAME run after `npm run testrail:execute`.
//
//   npm run testrail:create-run                # all frameworks, group by projectId
//   npm run testrail:create-run -- --framework be

const { parseArgs, selectFrameworks, banner, step } = require('./_cli.cjs');
const { loadForFramework, trimmed } = require('../env/envLoader.cjs');
const config = require('../testrail/config.cjs');
const TestRailClient = require('../testrail/client.cjs');
const MappingStore = require('../testrail/mappingStore.cjs');
const RunCreator = require('../testrail/runCreator.cjs');
const testFilter = require('../testFilter.cjs');

async function loadConfigsForFrameworks(selected) {
  const items = [];
  for (const fw of selected) {
    loadForFramework(fw);
    const cfg = config.load(fw);
    const missing = config.describeMissing(cfg);
    if (missing.length > 0) {
      throw new Error(`Missing TestRail config for ${fw.id}: ${missing.join(', ')}`);
    }
    items.push({ framework: fw, cfg });
  }
  return items;
}

function groupByProject(items) {
  const groups = new Map();
  for (const item of items) {
    const key = `${item.cfg.url}::${item.cfg.projectId}`;
    if (!groups.has(key)) groups.set(key, { url: item.cfg.url, projectId: item.cfg.projectId, members: [] });
    groups.get(key).members.push(item);
  }
  return [...groups.values()];
}

async function createRunForGroup(group, filter) {
  const first = group.members[0].cfg;
  const memberLabels = group.members.map((m) => m.framework.id).join('+');
  step(
    `Creating TestRail run in project ${group.projectId} — combining ` +
      `${group.members.length} framework(s): ${memberLabels}`
  );

  // Union of case ids — preserves the order each member would normally use.
  const caseIds = [];
  const seen = new Set();
  for (const member of group.members) {
    const store = new MappingStore(member.cfg.mappingFile, member.cfg.runContextFile);
    const mapping = store.loadMapping();
    const allowedIds = filter && filter.enabled ? filter.idsForFramework(member.framework) : null;
    const effectiveMapping =
      filter && filter.enabled
        ? testFilter.filterMappingKeys(mapping, allowedIds)
        : mapping;
    const ids = Object.values(effectiveMapping);
    if (ids.length === 0) {
      if (filter && filter.enabled) {
        process.stderr.write(
          `  ⊘ ${member.framework.id}: no cases in filter — skipping for this run.\n`
        );
        continue;
      }
      throw new Error(
        `caseMapping.json is empty for ${member.framework.id}. ` +
          'Run `npm run testrail:import` first.'
      );
    }
    for (const id of ids) {
      const key = String(id);
      if (!seen.has(key)) {
        seen.add(key);
        caseIds.push(id);
      }
    }
  }

  if (caseIds.length === 0) {
    process.stderr.write(
      `  ⊘ Skipping TestRail run for project ${group.projectId} — no cases after filter.\n`
    );
    return null;
  }

  const client = new TestRailClient({
    url: first.url,
    username: first.username,
    password: first.password
  });
  const runCreator = new RunCreator({
    client,
    projectId: first.projectId,
    runName: first.runName,
    environment: first.environment,
    baseUrl: first.url
  });
  const runContext = await runCreator.createRun(caseIds, {
    label: memberLabels.length > 0 ? memberLabels : undefined
  });

  // Persist the same runContext to every member framework so their
  // reporters all see the same runId.
  for (const member of group.members) {
    const store = new MappingStore(member.cfg.mappingFile, member.cfg.runContextFile);
    store.saveRunContext({
      ...runContext,
      framework: member.framework.id,
      sharedWith: group.members.map((m) => m.framework.id)
    });
  }

  process.stderr.write(
    `  ✓ Created run ${runContext.runId} (${caseIds.length} case(s))` +
      (runContext.runUrl ? `\n  ${runContext.runUrl}` : '') +
      '\n'
  );
  return runContext;
}

async function main() {
  const args = parseArgs();
  const { selected, explicit } = selectFrameworks(args);

  let filterOverrides;
  if (args.flags['test-filter'] === true) filterOverrides = { enabled: true };
  else if (args.flags['test-filter'] === false) filterOverrides = { enabled: false };
  const filter = testFilter.resolve(filterOverrides);
  if (filter.enabled) {
    filter.logSummary();
  }

  banner(
    explicit
      ? `TestRail create-run — ${selected[0].displayName}`
      : `TestRail create-run — all frameworks (${selected.length})`
  );

  const items = await loadConfigsForFrameworks(selected);
  const groups = groupByProject(items);

  if (!explicit && groups.length > 1) {
    process.stderr.write(
      `  Frameworks span ${groups.length} TestRail projects — creating ${groups.length} separate runs.\n`
    );
  }

  for (const group of groups) {
    await createRunForGroup(group, filter);
  }
  process.stderr.write('\nRun creation completed.\n');
}

main().catch((err) => {
  process.stderr.write(`[testrail:create-run] FAILED: ${err.message}\n`);
  process.exit(1);
});
