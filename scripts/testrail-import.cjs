#!/usr/bin/env node
'use strict';

// Sync `testrail/testcases.md` -> TestRail. For every parsed case:
//   - if `caseMapping.json[automationId]` exists → POST update_case
//   - otherwise → POST add_case (creating the case in the right section,
//                  creating the section first if it does not exist)
// Then write the updated mapping back to disk.

require('../src/reporting/envLoader.cjs');
const path = require('node:path');
const config = require('../src/reporting/testrail/testRailConfig.cjs');
const TestRailClient = require('../src/reporting/testrail/testRailClient.cjs');
const MappingStore = require('../src/reporting/testrail/mappingStore.cjs');
const { parseFile } = require('../src/reporting/testrail/markdownTestCaseParser.cjs');
const { PROJECT_ROOT } = require('../src/reporting/envLoader.cjs');

function log(msg) {
  process.stderr.write(`[testRailImport] ${msg}\n`);
}

async function main() {
  const cfg = config.load();
  if (!cfg.enabled) {
    log('TESTRAIL_INTEGRATION is not true; running anyway because the user invoked the CLI explicitly.');
  }
  if (!config.hasRequired(cfg)) {
    throw new Error(
      'Missing TESTRAIL_URL / TESTRAIL_USERNAME / TESTRAIL_PASSWORD / TESTRAIL_PROJECT_ID — populate .env first.'
    );
  }

  const casesFile = path.resolve(PROJECT_ROOT, cfg.testCasesFile);
  log(`Reading test cases from ${casesFile}`);
  const docs = parseFile(casesFile);
  log(`Parsed ${docs.length} case definition(s).`);

  if (docs.length === 0) {
    log('Nothing to import.');
    return;
  }

  const client = new TestRailClient(cfg.url, cfg.username, cfg.password);
  const store = new MappingStore(config.DEFAULT_MAPPING_FILE, config.DEFAULT_RUN_CONTEXT_FILE);
  const mapping = store.loadMapping();

  log(`Fetching existing TestRail sections for project ${cfg.projectId}…`);
  const existingSections = unwrapList(await client.getSections(cfg.projectId));
  const sectionByName = new Map();
  for (const s of existingSections) sectionByName.set(s.name, s.id);

  let created = 0;
  let updated = 0;

  for (const doc of docs) {
    if (!doc.section) {
      log(`SKIP ${doc.automationId}: missing **Section:** in markdown.`);
      continue;
    }
    let sectionId = sectionByName.get(doc.section);
    if (!sectionId) {
      log(`Creating section "${doc.section}"…`);
      const created = await client.addSection(cfg.projectId, { name: doc.section });
      sectionId = created.id;
      sectionByName.set(doc.section, sectionId);
    }

    const payload = buildCasePayload(doc, cfg);
    const existing = mapping[doc.automationId];
    if (existing) {
      try {
        await client.updateCase(existing, payload);
        updated += 1;
        log(`UPDATED ${doc.automationId} (case ${existing}) — "${doc.title}"`);
      } catch (err) {
        log(`UPDATE FAILED for ${doc.automationId}: ${err.message}`);
      }
    } else {
      try {
        const tc = await client.addCase(sectionId, payload);
        mapping[doc.automationId] = tc.id;
        created += 1;
        log(`CREATED ${doc.automationId} -> case ${tc.id} — "${doc.title}"`);
      } catch (err) {
        log(`CREATE FAILED for ${doc.automationId}: ${err.message}`);
      }
    }
  }

  store.saveMapping(mapping);
  log(`Done. created=${created} updated=${updated} mappingSize=${Object.keys(mapping).length}`);
  log(`Wrote ${config.DEFAULT_MAPPING_FILE}`);
}

function unwrapList(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.sections)) return payload.sections;
  if (payload && Array.isArray(payload.cases)) return payload.cases;
  return [];
}

function buildCasePayload(doc, cfg) {
  const payload = { title: `${doc.automationId} ${doc.title}` };
  if (cfg.templateId !== undefined) payload.template_id = cfg.templateId;
  if (doc.priorityId !== undefined) payload.priority_id = doc.priorityId;
  if (doc.typeId !== undefined) payload.type_id = doc.typeId;
  if (doc.references) payload.refs = doc.references;
  if (doc.preconditions) payload.custom_preconds = doc.preconditions;
  if (doc.steps) payload.custom_steps = doc.steps;
  if (doc.expected) payload.custom_expected = doc.expected;
  if (cfg.customQanameId !== undefined) payload.custom_qaname = cfg.customQanameId;
  return payload;
}

main().catch((err) => {
  process.stderr.write(`[testRailImport] FAILED: ${err.message}\n${err.stack ? err.stack + '\n' : ''}`);
  process.exit(1);
});
