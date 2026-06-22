#!/usr/bin/env node
/** Scan test-suites/**/*.test.js for TC-* ids and print TRACEABILITY rows. */
const fs = require('node:fs');
const path = require('node:path');

const LAYER_ROOT = path.resolve(__dirname, '..');
const SUITES_DIR = path.join(LAYER_ROOT, 'test-suites');
const TC_PATTERN = /(TC-[A-Z]+-\d+)/g;

const rows = [];

walk(SUITES_DIR, (filePath) => {
  const rel = path.relative(LAYER_ROOT, filePath).replace(/\\/g, '/');
  const content = fs.readFileSync(filePath, 'utf8');
  const ids = [...new Set(content.match(TC_PATTERN) ?? [])];
  for (const id of ids) {
    rows.push(`| ${id} | TBD | Backend | \`automation/backend/${rel}::${id}\` | Yes |`);
  }
});

console.log('# Traceability (generated)\n');
console.log('| TC-ID | Spec Reference | Module / Layer | Automation Path | ToBeAutomated |');
console.log('|---|---|---|---|---|');
for (const row of rows.sort()) {
  console.log(row);
}

function walk(dir, onFile) {
  if (!fs.existsSync(dir)) {
    return;
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, onFile);
    } else if (entry.isFile() && /\.test\.(js|ts)$/.test(entry.name)) {
      onFile(full);
    }
  }
}
