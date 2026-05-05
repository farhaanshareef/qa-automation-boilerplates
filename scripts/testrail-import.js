const path = require('path');
const { TestRailClient } = require('../testrail/client/testRailClient');
const { testRailConfig } = require('../testrail/config/testrailConfig');
const { CaseImporter } = require('../testrail/importer/caseImporter');
const { MappingStore } = require('../testrail/mappingStore/mappingStore');
const { MarkdownTestCaseParser } = require('../testrail/mdParser/markdownTestCaseParser');
const { TestCaseSchemaValidator } = require('../testrail/mdParser/testCaseSchemaValidator');

async function main() {
  validateConfig();

  const testCasesPath = path.resolve(process.cwd(), testRailConfig.testCasesFile);
  const parser = new MarkdownTestCaseParser();
  const validator = new TestCaseSchemaValidator();
  const testCases = parser.parseFile(testCasesPath);

  validator.validateAll(testCases);

  const client = new TestRailClient(testRailConfig);
  const mappingStore = new MappingStore(testRailConfig.mappingFile, testRailConfig.runContextFile);
  const importer = new CaseImporter({
    client,
    projectId: testRailConfig.projectId,
    mappingStore
  });

  const mapping = await importer.importCases(testCases);
  console.log(`[TestRail] Imported ${Object.keys(mapping).length} case mapping(s).`);
}

function validateConfig() {
  const missing = ['url', 'username', 'password', 'projectId'].filter((key) => !testRailConfig[key]);

  if (missing.length > 0) {
    throw new Error(`Missing TestRail config: ${missing.join(', ')}`);
  }
}

main().catch((error) => {
  console.error(`[TestRail] Import failed: ${error.message}`);
  process.exit(1);
});
