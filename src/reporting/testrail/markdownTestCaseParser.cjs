'use strict';

// Parse `testrail/testcases.md` into structured TestCaseDoc records that the
// importer can sync to TestRail.
//
// File schema (one block per case):
//
//   ## TC-MOBILE-001 Echo Box screen opens from landing screen
//   - **Section:** Echo Box
//   - **Priority:** 2
//   - **Type:** 1
//   - **References:** TC-001
//
//   **Preconditions:**
//   App is installed and on landing screen.
//
//   **Steps:**
//   1. Tap "Echo Box" tile on landing.
//   2. Wait for Echo Screen.
//
//   **Expected Result:**
//   "Echo Screen" header is visible.

const fs = require('node:fs');

const TC_HEADER = /^##\s+([A-Z]+-[A-Z]+-\d+)\s+(.+?)\s*$/;
const META_LINE = /^-\s+\*\*([^*]+):\*\*\s+(.*?)\s*$/;
const SECTION_HEADER = /^\*\*([^*]+):\*\*\s*$/;

function parseFile(filepath) {
  if (!fs.existsSync(filepath)) {
    throw new Error(`testcases.md not found: ${filepath}`);
  }
  const text = fs.readFileSync(filepath, 'utf8').replace(/\r\n/g, '\n');
  const lines = text.split('\n');

  const cases = [];
  let current = null;
  let bodySection = null; // 'preconditions' | 'steps' | 'expected'

  function pushCurrent() {
    if (!current) return;
    if (current.preconditionsBuf) current.preconditions = current.preconditionsBuf.join('\n').trim();
    if (current.stepsBuf) current.steps = current.stepsBuf.join('\n').trim();
    if (current.expectedBuf) current.expected = current.expectedBuf.join('\n').trim();
    delete current.preconditionsBuf;
    delete current.stepsBuf;
    delete current.expectedBuf;
    cases.push(current);
  }

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, '');
    const tcMatch = line.match(TC_HEADER);
    if (tcMatch) {
      pushCurrent();
      current = {
        automationId: tcMatch[1],
        title: tcMatch[2],
        section: '',
        priorityId: undefined,
        typeId: undefined,
        references: '',
        preconditions: '',
        steps: '',
        expected: '',
        preconditionsBuf: [],
        stepsBuf: [],
        expectedBuf: []
      };
      bodySection = null;
      continue;
    }

    if (!current) continue;

    const metaMatch = line.match(META_LINE);
    if (metaMatch) {
      const key = metaMatch[1].trim().toLowerCase();
      const value = metaMatch[2].trim();
      if (key === 'section') current.section = value;
      else if (key === 'priority') current.priorityId = Number(value) || undefined;
      else if (key === 'type') current.typeId = Number(value) || undefined;
      else if (key === 'references') current.references = value;
      bodySection = null;
      continue;
    }

    const sectionMatch = line.match(SECTION_HEADER);
    if (sectionMatch) {
      const k = sectionMatch[1].trim().toLowerCase();
      if (k.startsWith('precondition')) bodySection = 'preconditions';
      else if (k === 'steps') bodySection = 'steps';
      else if (k.startsWith('expected')) bodySection = 'expected';
      else bodySection = null;
      continue;
    }

    if (bodySection === 'preconditions') current.preconditionsBuf.push(line);
    else if (bodySection === 'steps') current.stepsBuf.push(line);
    else if (bodySection === 'expected') current.expectedBuf.push(line);
  }
  pushCurrent();
  return cases;
}

module.exports = { parseFile };
