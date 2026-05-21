#!/usr/bin/env node
/* eslint-disable no-console */
'use strict';

// verify-kit.cjs
// Static sanity-check for the QA Lead Kit after migration.
//   - Parses YAML frontmatter on every .cursor/agents/*.md and .cursor/rules/*.mdc
//   - Finds backtick-quoted file paths and checks they exist
//   - Counts leftover old-layout path references (should be 0 in kit files)
//   - Reports broken cross-refs grouped by file
//
// Run from repo root:  node scripts/verify-kit.cjs

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const KIT_DIRS = ['.cursor', 'prompts', 'rules', 'templates'];
const KIT_ROOT_FILES = [
  'AGENTS.md',
  '.cursorrules',
  'CursorREADME.md',
  'PROMPT.md',
  'CHANGELOG.md',
  'SPECS_BASED_DEVELOPMENT_GUIDE.md',
  'project-rules.mdc'
];

// Path patterns that should NOT appear outside the migration override section.
// (These are the old layout the kit assumed before this repo's hybrid framework.)
const OLD_LAYOUT_PATTERNS = [
  /\bautomation\/api-(?:js|ts|java|python)\//g,
  /\bautomation\/frontend-(?:js|ts|java|python)\//g,
  /\bautomation\/mobile-(?:js|ts|java|python)\//g,
  /\bautomation\/shared\//g,
  /\brun_sequential_and_report\.py/g
];

// Files allowed to contain old-layout paths (override blocks intentionally
// name what was replaced; migration and verify scripts contain the regexes).
const OLD_LAYOUT_ALLOWLIST = new Set(
  [
    'AGENTS.md',
    '.cursor/rules/qa-automation-agent.mdc',
    '.cursor/agents/qa-pipeline-orchestrator.md',
    'scripts/migrate-kit-paths.cjs',
    'scripts/verify-kit.cjs'
  ].map((p) => path.normalize(p))
);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      walk(full, out);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (['.md', '.mdc', '.rules', '.cursorrules'].includes(ext) || entry.name === '.cursorrules') {
        out.push(full);
      }
    }
  }
  return out;
}

function loadKitFiles() {
  const files = [];
  for (const d of KIT_DIRS) walk(path.join(ROOT, d), files);
  for (const f of KIT_ROOT_FILES) {
    const p = path.join(ROOT, f);
    if (fs.existsSync(p)) files.push(p);
  }
  return files;
}

function parseFrontmatter(content) {
  if (!content.startsWith('---')) return null;
  const end = content.indexOf('\n---', 4);
  if (end === -1) return null;
  return content.slice(4, end);
}

function findBacktickPaths(content) {
  const re = /`([^`]+\.(md|mdc|rules|cjs|js|ts|json|py))`/g;
  const out = new Set();
  let m;
  while ((m = re.exec(content)) !== null) {
    const p = m[1];
    if (p.includes(' ') || p.startsWith('http')) continue;
    if (p.startsWith('<') || p.startsWith('${')) continue;
    out.add(p);
  }
  return [...out];
}

function resolvesIn(p, dirOfFile) {
  // Try: relative to file dir; relative to repo root.
  const candidates = [path.resolve(dirOfFile, p), path.resolve(ROOT, p)];
  return candidates.find((c) => fs.existsSync(c));
}

function main() {
  const files = loadKitFiles();
  let frontmatterFails = 0;
  let oldPathHits = [];
  let brokenRefs = [];
  let checkedRefs = 0;

  for (const file of files) {
    const rel = path.relative(ROOT, file);
    const content = fs.readFileSync(file, 'utf8');

    // Frontmatter check (only for files that should have one)
    if (rel.startsWith('.cursor' + path.sep + 'agents' + path.sep) && rel.endsWith('.md')) {
      const fm = parseFrontmatter(content);
      if (!fm) {
        frontmatterFails += 1;
        brokenRefs.push({ file: rel, problem: 'missing YAML frontmatter' });
      } else if (!/^\s*name:/m.test(fm)) {
        frontmatterFails += 1;
        brokenRefs.push({ file: rel, problem: 'frontmatter missing name:' });
      }
    }

    // Old-layout path check
    if (!OLD_LAYOUT_ALLOWLIST.has(path.normalize(rel))) {
      for (const pat of OLD_LAYOUT_PATTERNS) {
        const matches = content.match(pat);
        if (matches) {
          oldPathHits.push({ file: rel, pattern: String(pat), count: matches.length, sample: matches[0] });
        }
      }
    }

    // Cross-ref check
    const paths = findBacktickPaths(content);
    const dirOfFile = path.dirname(file);
    for (const p of paths) {
      checkedRefs += 1;
      // Skip obvious literal patterns / glob / wildcards
      if (p.includes('*') || p.includes('<') || p.includes('${') || p.includes('|')) continue;
      // Skip pure filename without dir hint (e.g., `package.json`)
      if (!p.includes('/') && !p.includes('\\')) continue;
      const resolved = resolvesIn(p, dirOfFile);
      if (!resolved) {
        brokenRefs.push({ file: rel, problem: `path does not exist: \`${p}\`` });
      }
    }
  }

  console.log(`Scanned ${files.length} kit files. Checked ${checkedRefs} backtick paths.\n`);
  if (oldPathHits.length === 0) {
    console.log('✅ No leftover old-layout paths in kit files.\n');
  } else {
    console.log(`⚠ ${oldPathHits.length} leftover old-layout occurrence(s):`);
    for (const h of oldPathHits.slice(0, 20)) {
      console.log(`  ${h.file}  (${h.count}× ${h.sample})`);
    }
    if (oldPathHits.length > 20) console.log(`  ... and ${oldPathHits.length - 20} more`);
    console.log();
  }

  if (brokenRefs.length === 0) {
    console.log('✅ No broken cross-references.\n');
  } else {
    console.log(`⚠ ${brokenRefs.length} broken cross-reference(s) / frontmatter issue(s):`);
    const byFile = brokenRefs.reduce((acc, r) => {
      (acc[r.file] = acc[r.file] || []).push(r.problem);
      return acc;
    }, {});
    for (const [f, problems] of Object.entries(byFile).slice(0, 25)) {
      console.log(`  ${f}`);
      for (const p of problems.slice(0, 4)) console.log(`    - ${p}`);
      if (problems.length > 4) console.log(`    - ... +${problems.length - 4} more`);
    }
    const total = Object.keys(byFile).length;
    if (total > 25) console.log(`  ... and ${total - 25} more files`);
  }

  console.log();
  console.log(`Summary: ${frontmatterFails} frontmatter issue(s), ${oldPathHits.length} old-path occurrence(s), ${brokenRefs.length - frontmatterFails} broken reference(s).`);
}

main();
