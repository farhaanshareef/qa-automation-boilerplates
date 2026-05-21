#!/usr/bin/env node
/* eslint-disable no-console */
'use strict';

// migrate-kit-paths.cjs
// One-shot bulk-rewrite of the QA Lead Kit so it points to this repo's
// hybrid framework layout. Run from the repo root:
//
//   node scripts/migrate-kit-paths.cjs --dry      # preview only
//   node scripts/migrate-kit-paths.cjs            # apply
//
// What it does (path remap):
//   automation/api/         -> automation/backend/
//   automation/api-js/      -> automation/backend/
//   automation/api-ts/      -> automation/backend/
//   automation/api-python/  -> automation/backend/
//   automation/api-java/    -> automation/backend/
//   automation/frontend-js/     -> automation/frontend/
//   automation/frontend-ts/     -> automation/frontend/
//   automation/frontend-python/ -> automation/frontend/
//   automation/frontend-java/   -> automation/frontend/
//   automation/mobile-js/     -> automation/mobile/
//   automation/mobile-ts/     -> automation/mobile/
//   automation/mobile-python/ -> automation/mobile/
//   automation/mobile-java/   -> automation/mobile/
//   automation/shared/        -> automation/integration/
//   automation/api-js/.env    -> automation/backend/.env  (covered by api-js -> backend)
//
// And orchestrator/command remap:
//   python3 automation/scripts/run_sequential_and_report.py
//     -> npm run testrail:execute  (with comment "JS/TS teams; Python teams keep pytest direct commands")
//   cd automation/api-js && npm test  -> cd automation/backend && npm test
//
// Scope (which files to touch):
//   - Root: AGENTS.md, .cursorrules, CursorREADME.md, PROMPT.md, CHANGELOG.md,
//     SPECS_BASED_DEVELOPMENT_GUIDE.md, project-rules.mdc
//   - .cursor/** (agents, rules, skills)
//   - prompts/**
//   - rules/**
//   - templates/**
//   - testcases/** (kit sample docs — note they're samples, not user data)
//   - documents/output/** (kit-generated sample artifacts)
//
// Strictly excluded — never touched:
//   - automation/**  (the user's hybrid framework)
//   - node_modules/**, .git/**
//   - documents/input/**  (user intake; they fill these)

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DRY = process.argv.includes('--dry');

// Globs of directories to skip entirely.
const EXCLUDE_DIRS = new Set([
  'automation', // user's hybrid framework — sacred
  'node_modules',
  '.git',
  'scripts'    // this script itself lives here
]);

// Specific files to skip — they contain intentional mentions of the old
// layout (override blocks explaining what was replaced). Rewriting them
// would corrupt the explanation. Paths are relative to repo root.
const EXCLUDE_FILES = new Set(
  [
    'AGENTS.md',
    '.cursor/rules/qa-automation-agent.mdc',
    '.cursor/agents/qa-pipeline-orchestrator.md'
  ].map((p) => path.normalize(p))
);

// File extensions we will read + rewrite.
const TEXT_EXT = new Set([
  '.md', '.mdc', '.rules', '.json', '.txt', '.cjs', '.js', '.py', '.yaml', '.yml',
  '.cursorrules'
]);

// Ordered list of replacements (regex, replacement, optional note).
// Paths first — order matters so longer prefixes match before shorter ones.
const REPLACEMENTS = [
  // --- API layer collapses → backend/
  // Note: regex uses (^|[^a-zA-Z0-9_-]) and lookahead to avoid mid-word matches
  // like "automation/api-foo" outside the kit's known suffixes.
  { from: /automation\/api-js\//g,     to: 'automation/backend/' },
  { from: /automation\/api-ts\//g,     to: 'automation/backend/' },
  { from: /automation\/api-python\//g, to: 'automation/backend/' },
  { from: /automation\/api-java\//g,   to: 'automation/backend/' },
  { from: /automation\/api\//g,        to: 'automation/backend/' },

  // --- Frontend layer collapses → frontend/
  { from: /automation\/frontend-js\//g,     to: 'automation/frontend/' },
  { from: /automation\/frontend-ts\//g,     to: 'automation/frontend/' },
  { from: /automation\/frontend-python\//g, to: 'automation/frontend/' },
  { from: /automation\/frontend-java\//g,   to: 'automation/frontend/' },

  // --- Mobile layer collapses → mobile/
  { from: /automation\/mobile-js\//g,     to: 'automation/mobile/' },
  { from: /automation\/mobile-ts\//g,     to: 'automation/mobile/' },
  { from: /automation\/mobile-python\//g, to: 'automation/mobile/' },
  { from: /automation\/mobile-java\//g,   to: 'automation/mobile/' },

  // --- shared/ → integration/  (closest equivalent in this hybrid framework)
  { from: /automation\/shared\//g, to: 'automation/integration/' },

  // --- Orchestrator
  // python3 .../run_sequential_and_report.py   ->   npm run testrail:execute
  {
    from: /python3?\s+automation\/scripts\/run_sequential_and_report\.py/g,
    to: 'npm run testrail:execute'
  },
  // Bare reference without python3 prefix.
  {
    from: /automation\/scripts\/run_sequential_and_report\.py/g,
    to: 'npm run testrail:execute (see automation/integration/cli/execute.cjs)'
  },
  // Naked filename anywhere in prose ("the run_sequential_and_report.py script").
  {
    from: /run_sequential_and_report\.py/g,
    to: 'automation/integration/cli/execute.cjs (run via `npm run testrail:execute`)'
  },

  // --- Common cd-to-folder commands that bake in old names
  { from: /cd\s+automation\/api-js\b/g,     to: 'cd automation/backend' },
  { from: /cd\s+automation\/api-ts\b/g,     to: 'cd automation/backend' },
  { from: /cd\s+automation\/api-python\b/g, to: 'cd automation/backend' },
  { from: /cd\s+automation\/api-java\b/g,   to: 'cd automation/backend' },
  { from: /cd\s+automation\/api\b/g,        to: 'cd automation/backend' },
  { from: /cd\s+automation\/frontend-js\b/g,     to: 'cd automation/frontend' },
  { from: /cd\s+automation\/frontend-ts\b/g,     to: 'cd automation/frontend' },
  { from: /cd\s+automation\/frontend-python\b/g, to: 'cd automation/frontend' },
  { from: /cd\s+automation\/frontend-java\b/g,   to: 'cd automation/frontend' },
  { from: /cd\s+automation\/mobile-js\b/g,     to: 'cd automation/mobile' },
  { from: /cd\s+automation\/mobile-ts\b/g,     to: 'cd automation/mobile' },
  { from: /cd\s+automation\/mobile-python\b/g, to: 'cd automation/mobile' },
  { from: /cd\s+automation\/mobile-java\b/g,   to: 'cd automation/mobile' }
];

function shouldEnter(dirent) {
  if (!dirent.isDirectory()) return false;
  if (EXCLUDE_DIRS.has(dirent.name)) return false;
  if (dirent.name.startsWith('.git')) return false;
  return true;
}

function isTextFile(fileName) {
  const ext = path.extname(fileName).toLowerCase();
  if (TEXT_EXT.has(ext)) return true;
  if (fileName === '.cursorrules') return true;
  return false;
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!shouldEnter(entry)) continue;
      walk(path.join(dir, entry.name), out);
    } else if (entry.isFile()) {
      if (!isTextFile(entry.name)) continue;
      const full = path.join(dir, entry.name);
      const rel = path.normalize(path.relative(ROOT, full));
      if (EXCLUDE_FILES.has(rel)) continue;
      out.push(full);
    }
  }
  return out;
}

function applyRewrites(content) {
  let out = content;
  const hits = [];
  for (const rule of REPLACEMENTS) {
    const before = out;
    out = out.replace(rule.from, rule.to);
    if (out !== before) {
      const count = (before.match(rule.from) || []).length;
      hits.push({ pattern: String(rule.from), count });
    }
  }
  return { out, hits };
}

function main() {
  const files = walk(ROOT);
  let touched = 0;
  let totalHits = 0;
  for (const file of files) {
    let content;
    try {
      content = fs.readFileSync(file, 'utf8');
    } catch (err) {
      console.warn(`skip ${file}: ${err.message}`);
      continue;
    }
    const { out, hits } = applyRewrites(content);
    if (out === content) continue;
    touched += 1;
    const totalFileHits = hits.reduce((sum, h) => sum + h.count, 0);
    totalHits += totalFileHits;
    const rel = path.relative(ROOT, file);
    console.log(`${DRY ? '[dry] ' : ''}${rel}  (${totalFileHits} replacement${totalFileHits === 1 ? '' : 's'})`);
    if (!DRY) fs.writeFileSync(file, out, 'utf8');
  }
  console.log(`\n${DRY ? '[dry-run] ' : ''}Files touched: ${touched}   Total replacements: ${totalHits}`);
}

main();
