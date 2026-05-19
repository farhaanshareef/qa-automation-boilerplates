'use strict';

// Parses TestRail source markdown into a canonical TestCaseDoc shape that
// the importer understands. Supports BOTH formats currently in use across
// the sub-frameworks:
//
// (A) "key-value" — used by Backend-Automation + OrangeHRM-Automation
//     Test cases separated by `---` lines. Within a block:
//       ## Test Case ID: TC-FOO-001
//       Title: ...
//       Module: ...
//       Steps:
//       1. ...
//       Expected Result:
//       ...
//
// (B) "header-block" — used by Mobile-Automation
//     One block per `## TC-FOO-001 Title` heading.
//       ## TC-FOO-001 Title
//       - **Section:** ...
//       - **Priority:** 2
//       **Steps:**
//       1. ...
//       **Expected Result:**
//       ...
//
// The format is taken from framework.testRailMarkdownFormat. `'auto'` (or a
// missing value) tries header-block first when `## TC-` lines are found,
// otherwise falls back to key-value.
//
// Output (TestCaseDoc):
//   {
//     caseId, title, module (== section), description, actor, label, type,
//     priority, steps[], expectedResult, references, preconditions,
//     priorityId?, typeId?
//   }

const fs = require('node:fs');

const HEADER_BLOCK_HEADER = /^##\s+([A-Z]+-[A-Z]+-\d+)\s+(.+?)\s*$/;
const HEADER_BLOCK_META_LINE = /^-\s+\*\*([^*]+):\*\*\s+(.*?)\s*$/;
const HEADER_BLOCK_SECTION = /^\*\*([^*]+):\*\*\s*$/;

function parseFile(filePath, format = 'auto') {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Test cases markdown not found: ${filePath}`);
  }
  const content = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  return parseString(content, format);
}

function parseString(content, format = 'auto') {
  const chosen = format === 'auto' ? detectFormat(content) : format;
  if (chosen === 'header-block') {
    return parseHeaderBlock(content);
  }
  return parseKeyValue(content);
}

function detectFormat(content) {
  const headerHits = content.match(/^##\s+[A-Z]+-[A-Z]+-\d+\s+\S/gm) || [];
  const keyHits = content.match(/^##\s*Test Case ID:/gm) || [];
  if (headerHits.length > keyHits.length) return 'header-block';
  return 'key-value';
}

// ----- key-value format -----------------------------------------------------

function parseKeyValue(content) {
  return content
    .split(/^---$/m)
    .map((block) => block.trim())
    .filter((block) => block.includes('## Test Case ID:') || /Test Case ID:/i.test(block))
    .map((block) => parseKeyValueBlock(block));
}

function parseKeyValueBlock(block) {
  const caseId = extractSingleLineField(block, 'Test Case ID');
  const title = extractSingleLineField(block, 'Title');
  const doc = {
    caseId,
    automationId: caseId,
    title,
    description: extractSingleLineField(block, 'Description') || title,
    module: extractSingleLineField(block, 'Module'),
    actor: extractSingleLineField(block, 'Actor'),
    label: extractSingleLineField(block, 'Label'),
    type: extractSingleLineField(block, 'Type'),
    priority: extractSingleLineField(block, 'Priority'),
    references: extractSingleLineField(block, 'References'),
    preconditions: extractTextField(block, 'Preconditions'),
    steps: extractListField(block, 'Steps'),
    expectedResult: extractTextField(block, 'Expected Result')
  };
  doc.section = doc.module;
  return doc;
}

function extractSingleLineField(block, fieldName) {
  const pattern = new RegExp(`(?:^|\\n)(?:##\\s*)?${escapeRegex(fieldName)}:\\s*(.+)`, 'i');
  const match = block.match(pattern);
  return match ? match[1].trim() : '';
}

function extractListField(block, fieldName) {
  const text = extractSectionContent(block, fieldName);
  if (!text) return [];
  return text
    .split('\n')
    .map((line) => line.replace(/^\d+\.\s*/, '').replace(/^-\s*/, '').trim())
    .filter(Boolean);
}

function extractTextField(block, fieldName) {
  return extractSectionContent(block, fieldName).trim();
}

function extractSectionContent(block, fieldName) {
  const pattern = new RegExp(`${escapeRegex(fieldName)}:\\s*\\n([\\s\\S]*?)(?=\\n[A-Za-z ]+:|$)`, 'i');
  const match = block.match(pattern);
  return match ? match[1].trim() : '';
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ----- header-block format --------------------------------------------------

function parseHeaderBlock(content) {
  const lines = content.split('\n');
  const cases = [];
  let current = null;
  let bodySection = null;

  function pushCurrent() {
    if (!current) return;
    if (current._preconditionsBuf.length) current.preconditions = current._preconditionsBuf.join('\n').trim();
    if (current._stepsBuf.length) current.stepsText = current._stepsBuf.join('\n').trim();
    if (current._expectedBuf.length) current.expectedResult = current._expectedBuf.join('\n').trim();
    delete current._preconditionsBuf;
    delete current._stepsBuf;
    delete current._expectedBuf;

    if (!Array.isArray(current.steps) || current.steps.length === 0) {
      current.steps = (current.stepsText || '')
        .split('\n')
        .map((line) => line.replace(/^\d+\.\s*/, '').replace(/^-\s*/, '').trim())
        .filter(Boolean);
    }
    delete current.stepsText;

    if (!current.module && current.section) current.module = current.section;
    cases.push(current);
  }

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, '');
    const headerMatch = line.match(HEADER_BLOCK_HEADER);
    if (headerMatch) {
      pushCurrent();
      current = {
        caseId: headerMatch[1],
        automationId: headerMatch[1],
        title: headerMatch[2],
        description: headerMatch[2],
        section: '',
        module: '',
        references: '',
        preconditions: '',
        steps: [],
        expectedResult: '',
        priorityId: undefined,
        typeId: undefined,
        _preconditionsBuf: [],
        _stepsBuf: [],
        _expectedBuf: []
      };
      bodySection = null;
      continue;
    }
    if (!current) continue;

    const metaMatch = line.match(HEADER_BLOCK_META_LINE);
    if (metaMatch) {
      const key = metaMatch[1].trim().toLowerCase();
      const value = metaMatch[2].trim();
      if (key === 'section') {
        current.section = value;
        current.module = value;
      } else if (key === 'priority') {
        const n = Number(value);
        current.priorityId = Number.isFinite(n) ? n : undefined;
      } else if (key === 'type') {
        const n = Number(value);
        current.typeId = Number.isFinite(n) ? n : undefined;
      } else if (key === 'references') {
        current.references = value;
      }
      bodySection = null;
      continue;
    }

    const sectionMatch = line.match(HEADER_BLOCK_SECTION);
    if (sectionMatch) {
      const key = sectionMatch[1].trim().toLowerCase();
      if (key.startsWith('precondition')) bodySection = 'preconditions';
      else if (key === 'steps') bodySection = 'steps';
      else if (key.startsWith('expected')) bodySection = 'expected';
      else bodySection = null;
      continue;
    }

    if (bodySection === 'preconditions') current._preconditionsBuf.push(line);
    else if (bodySection === 'steps') current._stepsBuf.push(line);
    else if (bodySection === 'expected') current._expectedBuf.push(line);
  }
  pushCurrent();
  return cases;
}

module.exports = { parseFile, parseString, detectFormat };
