#!/usr/bin/env node
'use strict';

// `npm run testrail:prune` orchestrator.
//
// For each selected framework whose registry entry has supportsPrune=true,
// delete TestRail cases that no longer appear in testcases.md and trim them
// from caseMapping.json.
//
//   npm run testrail:prune                 # prune all eligible frameworks
//   npm run testrail:prune -- --framework be

const { parseArgs, selectFrameworks, banner, step } = require('./_cli.cjs');
const { loadForFramework } = require('../env/envLoader.cjs');
const config = require('../testrail/config.cjs');
const TestRailClient = require('../testrail/client.cjs');
const MappingStore = require('../testrail/mappingStore.cjs');
const mdParser = require('../testrail/mdParser.cjs');
const schemaValidator = require('../testrail/schemaValidator.cjs');

async function pruneOne(framework) {
  step(`Pruning TestRail orphans — ${framework.displayName}`);
  loadForFramework(framework);
  const cfg = config.load(framework);
  const missing = config.describeMissing(cfg);
  if (missing.length > 0) {
    throw new Error(`Missing TestRail config for ${framework.id}: ${missing.join(', ')}`);
  }

  const testCases = mdParser.parseFile(framework.testCasesFileAbs, framework.testRailMarkdownFormat || 'auto');
  schemaValidator.validateAll(testCases);
  const desired = new Set(testCases.map((tc) => tc.caseId));

  const mappingStore = new MappingStore(cfg.mappingFile, cfg.runContextFile);
  const mapping = mappingStore.loadMapping();

  const client = new TestRailClient({ url: cfg.url, username: cfg.username, password: cfg.password });
  const removed = [];
  const kept = [];
  let saw403 = false;

  for (const tcId of Object.keys(mapping)) {
    if (desired.has(tcId)) {
      kept.push(tcId);
      continue;
    }
    const numericId = mapping[tcId];
    try {
      await client.deleteCase(numericId);
      removed.push(`${tcId} (${numericId})`);
    } catch (err) {
      const message = err.message || String(err);
      if (/\bfailed:\s*404\b/.test(message)) {
        removed.push(`${tcId} (${numericId}) — already deleted in TestRail`);
      } else if (/\bfailed:\s*403\b/.test(message)) {
        saw403 = true;
        removed.push(
          `${tcId} (${numericId}) — mapping-only (API user cannot delete_case); remove manually in TestRail if needed`
        );
      } else {
        throw err;
      }
    }
    delete mapping[tcId];
  }

  mappingStore.saveMapping(mapping);

  if (saw403) {
    process.stderr.write(
      '  WARN: One or more delete_case calls returned HTTP 403. Orphan rows removed from caseMapping.json only.\n'
    );
  }

  process.stderr.write(
    `  ✓ kept ${kept.length}, removed ${removed.length} orphan(s).\n`
  );
  if (removed.length > 0) {
    process.stderr.write(`  Removed: ${removed.join('; ')}\n`);
  }
}

async function main() {
  const args = parseArgs();
  const { selected, explicit } = selectFrameworks(args);

  banner(
    explicit
      ? `TestRail prune — ${selected[0].displayName}`
      : `TestRail prune — all eligible frameworks`
  );

  const eligible = selected.filter((fw) => {
    if (fw.supportsPrune) return true;
    if (!explicit) {
      process.stderr.write(`  Skipping ${fw.id}: prune is not enabled in frameworks.json.\n`);
    }
    return false;
  });

  if (eligible.length === 0) {
    process.stderr.write('Nothing to prune.\n');
    return;
  }

  for (const fw of eligible) {
    await pruneOne(fw);
  }
  process.stderr.write('\nPrune completed.\n');
}

main().catch((err) => {
  process.stderr.write(`[testrail:prune] FAILED: ${err.message}\n`);
  process.exit(1);
});
