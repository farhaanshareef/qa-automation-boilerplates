#!/usr/bin/env node
'use strict';

// `npm run testrail:import` orchestrator.
//
//   npm run testrail:import                  # import all sub-frameworks
//   npm run testrail:import -- --framework be
//   npm run testrail:import -- -f mobile
//
// Each sub-framework's testcases.md → its own caseMapping.json. Markdown
// format auto-detected by core/testrail/mdParser.cjs.

const { parseArgs, selectFrameworks, banner, step } = require('./_cli.cjs');
const { loadForFramework } = require('../env/envLoader.cjs');
const config = require('../testrail/config.cjs');
const TestRailClient = require('../testrail/client.cjs');
const MappingStore = require('../testrail/mappingStore.cjs');
const CaseImporter = require('../testrail/importer.cjs');
const mdParser = require('../testrail/mdParser.cjs');
const schemaValidator = require('../testrail/schemaValidator.cjs');

async function importOne(framework) {
  step(`Importing TestRail cases — ${framework.displayName}`);
  loadForFramework(framework);
  const cfg = config.load(framework);
  const missing = config.describeMissing(cfg);
  if (missing.length > 0) {
    throw new Error(`Missing TestRail config for ${framework.id}: ${missing.join(', ')}`);
  }

  const testCasesAbs = framework.testCasesFileAbs;
  process.stderr.write(`  Source: ${testCasesAbs}\n`);
  const testCases = mdParser.parseFile(testCasesAbs, framework.testRailMarkdownFormat || 'auto');
  schemaValidator.validateAll(testCases);
  process.stderr.write(`  Parsed ${testCases.length} test case(s).\n`);

  const client = new TestRailClient({ url: cfg.url, username: cfg.username, password: cfg.password });
  const mappingStore = new MappingStore(cfg.mappingFile, cfg.runContextFile);

  // Mobile uses title-prefixed-with-TC-id; Backend/OrangeHRM do not.
  const titlePrefixWithId = framework.testRailMarkdownFormat === 'header-block';

  const importer = new CaseImporter({
    client,
    projectId: cfg.projectId,
    suiteId: cfg.suiteId,
    mappingStore,
    templateId: cfg.templateId,
    customQanameId: cfg.customQanameId,
    titlePrefixWithId,
    logger: {
      info: (msg) => process.stderr.write(`  ${msg}\n`),
      warn: (msg) => process.stderr.write(`  WARN: ${msg}\n`)
    }
  });

  const { mapping, created, updated } = await importer.importCases(testCases);
  process.stderr.write(
    `  ✓ ${framework.displayName}: created=${created} updated=${updated} ` +
      `mappingSize=${Object.keys(mapping).length}\n`
  );
  process.stderr.write(`  Wrote ${cfg.mappingFile}\n`);
}

async function main() {
  const args = parseArgs();
  const { selected, explicit } = selectFrameworks(args);

  banner(
    explicit
      ? `TestRail import — ${selected[0].displayName}`
      : `TestRail import — all frameworks (${selected.length})`
  );

  const failures = [];
  for (const fw of selected) {
    try {
      await importOne(fw);
    } catch (err) {
      failures.push({ id: fw.id, message: err.message });
      process.stderr.write(`  ✗ ${fw.id}: ${err.message}\n`);
    }
  }

  if (failures.length > 0) {
    process.stderr.write(`\nImport finished with ${failures.length} failure(s).\n`);
    process.exit(1);
  }
  process.stderr.write('\nImport completed successfully.\n');
}

main().catch((err) => {
  process.stderr.write(`[testrail:import] FAILED: ${err.message}\n`);
  process.exit(1);
});
