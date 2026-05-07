'use strict';

// Read/write helpers for the two persistent JSON files used by the TestRail
// pipeline:
//   - testrail/caseMapping.json   (TC-MOBILE-NNN -> TestRail case id; committed)
//   - testrail/runContext.json    (current run id + meta; per-machine, gitignored)

const fs = require('node:fs');
const path = require('node:path');

class MappingStore {
  constructor(mappingFile, runContextFile) {
    this.mappingFile = mappingFile;
    this.runContextFile = runContextFile;
  }

  loadMapping() {
    if (!fs.existsSync(this.mappingFile)) return {};
    try {
      const raw = fs.readFileSync(this.mappingFile, 'utf8');
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  saveMapping(mapping) {
    fs.mkdirSync(path.dirname(this.mappingFile), { recursive: true });
    const sortedKeys = Object.keys(mapping).sort();
    const ordered = {};
    for (const k of sortedKeys) ordered[k] = mapping[k];
    fs.writeFileSync(this.mappingFile, `${JSON.stringify(ordered, null, 2)}\n`, 'utf8');
  }

  loadRunContext() {
    if (!fs.existsSync(this.runContextFile)) return {};
    try {
      const raw = fs.readFileSync(this.runContextFile, 'utf8');
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  saveRunContext(ctx) {
    fs.mkdirSync(path.dirname(this.runContextFile), { recursive: true });
    fs.writeFileSync(this.runContextFile, `${JSON.stringify(ctx, null, 2)}\n`, 'utf8');
  }
}

module.exports = MappingStore;
