'use strict';

// Loads frameworks.json + resolves all referenced paths to absolute paths
// against the workspace root. Centralised so the CLIs, reporters, and config
// loaders all agree on where each sub-framework lives without re-reading
// the registry on their own.

const fs = require('node:fs');
const path = require('node:path');

const WORKSPACE_ROOT = path.resolve(__dirname, '..');
const REGISTRY_FILE = path.join(__dirname, 'frameworks.json');

let cached;

function load() {
  if (cached) return cached;

  const raw = fs.readFileSync(REGISTRY_FILE, 'utf8');
  const parsed = JSON.parse(raw);
  const frameworks = (parsed.frameworks || []).map((entry) => resolvePaths(entry));

  cached = {
    workspaceRoot: WORKSPACE_ROOT,
    frameworks,
    byId: Object.fromEntries(frameworks.map((f) => [f.id, f]))
  };
  return cached;
}

function resolvePaths(entry) {
  const rootAbs = path.resolve(WORKSPACE_ROOT, entry.root);
  const resolved = {
    ...entry,
    rootAbs,
    testCasesFileAbs: entry.testCasesFile
      ? path.resolve(rootAbs, entry.testCasesFile)
      : undefined,
    mappingFileAbs: entry.mappingFile ? path.resolve(rootAbs, entry.mappingFile) : undefined,
    runContextFileAbs: entry.runContextFile
      ? path.resolve(rootAbs, entry.runContextFile)
      : undefined,
    testsDirAbs: entry.testsDir ? path.resolve(rootAbs, entry.testsDir) : undefined,
    junitFileAbs: entry.junitFile ? path.resolve(rootAbs, entry.junitFile) : undefined,
    tcIdRegexCompiled: entry.tcIdRegex ? new RegExp(entry.tcIdRegex, 'g') : null
  };
  return resolved;
}

function listAll() {
  return load().frameworks;
}

function byId(id) {
  if (!id) return undefined;
  const reg = load();
  const lowered = String(id).toLowerCase().trim();
  if (reg.byId[lowered]) return reg.byId[lowered];
  for (const fw of reg.frameworks) {
    if (fw.id === lowered) return fw;
    if (Array.isArray(fw.aliases) && fw.aliases.includes(lowered)) return fw;
  }
  return undefined;
}

function resolveSelector(argv = process.argv) {
  // Returns an array of one framework (when --framework <id> present) or all.
  const idx = argv.findIndex((arg) => arg === '--framework' || arg === '-f');
  if (idx === -1 || !argv[idx + 1]) {
    return { selected: listAll(), explicit: false };
  }
  const requested = argv[idx + 1];
  const fw = byId(requested);
  if (!fw) {
    const known = listAll()
      .map((f) => `${f.id}${f.aliases ? ` (aka ${f.aliases.join(', ')})` : ''}`)
      .join(', ');
    throw new Error(`Unknown --framework "${requested}". Known: ${known}.`);
  }
  return { selected: [fw], explicit: true };
}

function workspaceRoot() {
  return WORKSPACE_ROOT;
}

module.exports = { load, listAll, byId, resolveSelector, workspaceRoot };
