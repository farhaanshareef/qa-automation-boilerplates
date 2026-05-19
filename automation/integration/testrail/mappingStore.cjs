'use strict';

// JSON-backed mapping/runContext store.
//   - caseMapping.json: {"TC-FOO-001": 12345, ...} committed to git
//   - runContext.json:  current TestRail run id + meta; per-machine, gitignored
//
// Writes use sorted keys for deterministic diffs (matches Mobile's behaviour
// before the hybrid refactor; Backend/OrangeHRM previously wrote unsorted —
// switching to sorted will not change semantics, only diff stability).

const fs = require('node:fs');
const path = require('node:path');

class MappingStore {
  constructor(mappingFile, runContextFile) {
    if (!mappingFile) {
      throw new Error('MappingStore: mappingFile is required');
    }
    this.mappingFile = mappingFile;
    this.runContextFile = runContextFile || null;
  }

  loadMapping() {
    return this._readJson(this.mappingFile, {});
  }

  saveMapping(mapping) {
    const sorted = {};
    for (const key of Object.keys(mapping || {}).sort()) {
      sorted[key] = mapping[key];
    }
    this._writeJson(this.mappingFile, sorted);
  }

  loadRunContext() {
    if (!this.runContextFile) return {};
    return this._readJson(this.runContextFile, {});
  }

  saveRunContext(ctx) {
    if (!this.runContextFile) {
      throw new Error('MappingStore.saveRunContext: runContextFile was not provided.');
    }
    this._writeJson(this.runContextFile, ctx);
  }

  _readJson(filePath, fallback) {
    if (!fs.existsSync(filePath)) return fallback;
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  _writeJson(filePath, data) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  }
}

module.exports = MappingStore;
module.exports.MappingStore = MappingStore;
