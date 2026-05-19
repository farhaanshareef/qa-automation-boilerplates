'use strict';

// Parses a JUnit XML file into the canonical TestRecord[] shape used by the
// publish flow. Only used by Backend-Automation today (Vitest 4 + Windows
// quirk needed a fallback that runs after Vitest exits), but the
// implementation is generic.

const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');

function decodeXmlEntities(value) {
  if (!value) return '';
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function isRateOrQuotaLimitedMessage(text) {
  const lower = String(text || '').toLowerCase();
  return (
    lower.includes('rate_limit_exceeded') ||
    lower.includes('rate limit') ||
    lower.includes('free-tier limit') ||
    lower.includes('quota') ||
    (lower.includes('429') && lower.includes('rate'))
  );
}

function extractFailureMessage(inner) {
  const failure = inner.match(/<failure[^>]*message="([^"]*)"/);
  if (failure) return decodeXmlEntities(failure[1]);
  const error = inner.match(/<error[^>]*message="([^"]*)"/);
  if (error) return decodeXmlEntities(error[1]);
  return inner.slice(0, 4000);
}

function parseString(xml) {
  const records = [];
  const re = /<testcase\b([^>]*)(?:\/>|>([\s\S]*?)<\/testcase>)/g;
  let match = re.exec(xml);
  while (match !== null) {
    const attrs = match[1];
    const inner = match[2] || '';
    const nameMatch = attrs.match(/(?:^|\s)name="([^"]*)"/);
    const timeMatch = attrs.match(/(?:^|\s)time="([^"]*)"/);
    if (nameMatch) {
      const fullTitle = decodeXmlEntities(nameMatch[1]);
      let status = 'passed';
      if (/<skipped\b/.test(inner)) {
        status = 'skipped';
      } else if (/<failure\b/.test(inner) || /<error\b/.test(inner)) {
        const text = extractFailureMessage(inner);
        status = isRateOrQuotaLimitedMessage(text) ? 'rate_limited' : 'failed';
      }
      const seconds = timeMatch ? Number(timeMatch[1]) : 0;
      const durationMs = Number.isFinite(seconds) ? seconds * 1000 : 0;
      records.push({
        title: fullTitle,
        fullTitle,
        status,
        duration: durationMs,
        durationMs,
        errorMessage: extractFailureMessage(inner),
        filePath: ''
      });
    }
    match = re.exec(xml);
  }
  return records;
}

function parseFile(junitFile) {
  if (!fs.existsSync(junitFile)) return [];
  return parseString(fs.readFileSync(junitFile, 'utf8'));
}

async function readWithRetry(junitFile, { maxAttempts = 60, intervalMs = 100, minMtimeMs } = {}) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    if (fs.existsSync(junitFile)) {
      let fresh = true;
      if (typeof minMtimeMs === 'number') {
        try {
          const { mtimeMs } = fs.statSync(junitFile);
          fresh = mtimeMs >= minMtimeMs - 3000;
        } catch {
          fresh = false;
        }
      }
      if (fresh) {
        const xml = fs.readFileSync(junitFile, 'utf8');
        const records = parseString(xml);
        if (records.length > 0) return records;
      }
    }
    if (attempt < maxAttempts) await delay(intervalMs);
  }
  return [];
}

function resolveDefault(workspaceRoot) {
  return path.resolve(workspaceRoot, 'reports', 'junit.xml');
}

module.exports = { parseString, parseFile, readWithRetry, resolveDefault };
