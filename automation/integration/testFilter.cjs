'use strict';

// Selective test execution by automation ID (TC-REQRES-001, WEB-ADMIN-001, …).
//
// Toggle FILTER_ENABLED below, or use CLI: --test-filter / --no-test-filter
// IDs: test-filter.txt (copy from test-filter.example.txt)

const fs = require('node:fs');
const path = require('node:path');
const { workspaceRoot } = require('./frameworks.cjs');
const { asBool, trimmed } = require('./env/envLoader.cjs');

/** Set to true to run only IDs listed in test-filter.txt. */
const FILTER_ENABLED = false;

const DEFAULT_FILE = 'test-filter.txt';
const EXAMPLE_FILE = 'test-filter.example.txt';
const ID_PATTERN = /^[A-Z][A-Z0-9]*-[A-Z0-9]+-\d+$/i;

function isEnabled(overrides = {}) {
  if (overrides.enabled === true) return true;
  if (overrides.enabled === false) return false;
  return FILTER_ENABLED;
}

function resolveFilePath() {
  const fromEnv = trimmed('TEST_FILTER_FILE');
  if (fromEnv) {
    return path.isAbsolute(fromEnv) ? fromEnv : path.resolve(workspaceRoot(), fromEnv);
  }
  const root = workspaceRoot();
  const primary = path.resolve(root, DEFAULT_FILE);
  if (fs.existsSync(primary)) return primary;
  const example = path.resolve(root, EXAMPLE_FILE);
  if (fs.existsSync(example)) return example;
  return primary;
}

function parseFile(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `Test filter is enabled but file not found: ${filePath}\n` +
        `Copy ${EXAMPLE_FILE} to ${DEFAULT_FILE} in the automation folder, or set FILTER_ENABLED=false in testFilter.cjs.`
    );
  }
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  const ids = [];
  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine || trimmedLine.startsWith('#')) continue;
    const token = trimmedLine.split(/\s+/)[0].trim();
    if (token) ids.push(token.toUpperCase());
  }
  if (ids.length === 0) {
    throw new Error(`Test filter file is empty (no test case IDs): ${filePath}`);
  }
  return [...new Set(ids)];
}

function escapeRegex(fragment) {
  return String(fragment).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildGrepPattern(ids) {
  return ids.map(escapeRegex).join('|');
}

function idsForFramework(framework, allIds) {
  if (!framework) {
    return allIds.filter((id) => ID_PATTERN.test(id));
  }

  const prefix = framework.tcIdPrefix ? String(framework.tcIdPrefix).trim() : '';
  if (prefix) {
    if (prefix === 'WEB') {
      return allIds.filter((id) => id.startsWith('WEB-'));
    }
    const withDash = prefix.endsWith('-') ? prefix : `${prefix}-`;
    return allIds.filter((id) => id.startsWith(withDash) || id.startsWith(prefix));
  }

  if (framework.tcIdRegexCompiled) {
    const re = new RegExp(framework.tcIdRegexCompiled.source, framework.tcIdRegexCompiled.flags);
    return allIds.filter((id) => {
      re.lastIndex = 0;
      return re.test(id);
    });
  }

  return allIds.filter((id) => ID_PATTERN.test(id));
}

function resolve(overrides = {}) {
  const enabled = isEnabled(overrides);
  if (!enabled) {
    return {
      enabled: false,
      filePath: null,
      ids: [],
      grepPattern: null,
      idsForFramework: () => null,
      logSummary: () => {}
    };
  }

  const filePath = resolveFilePath();
  const ids = parseFile(filePath);
  const grepPattern = buildGrepPattern(ids);

  return {
    enabled: true,
    filePath,
    ids,
    grepPattern,
    idsForFramework(framework) {
      return idsForFramework(framework, ids);
    },
    grepPatternFor(framework) {
      const subset = idsForFramework(framework, ids);
      if (subset.length === 0) return null;
      return buildGrepPattern(subset);
    },
    logSummary(log = process.stderr) {
      log.write(`  Test filter ON — ${ids.length} id(s) from ${filePath}\n`);
      log.write(`  ${ids.join(', ')}\n`);
    }
  };
}

function filterMappingKeys(mapping, allowedIds) {
  if (!allowedIds || allowedIds.length === 0) return {};
  const allow = new Set(allowedIds);
  const out = {};
  for (const [automationId, caseId] of Object.entries(mapping || {})) {
    if (allow.has(String(automationId).toUpperCase())) {
      out[automationId] = caseId;
    }
  }
  return out;
}

function parseIdsEnv(value) {
  if (!value) return [];
  return value
    .split(',')
    .map((part) => part.trim().toUpperCase())
    .filter(Boolean);
}

function isActiveForCqm() {
  if (asBool(trimmed('HYBRID_TEST_FILTER_ENABLED'), false)) return true;
  if (trimmed('HYBRID_TEST_FILTER_IDS')) return true;
  if (trimmed('HYBRID_TEST_FILTER_GREP')) return true;
  return isEnabled();
}

function allowedIdsForFramework(framework) {
  const fromEnv = parseIdsEnv(trimmed('HYBRID_TEST_FILTER_IDS'));
  if (fromEnv.length > 0) return fromEnv;

  if (!isActiveForCqm()) return null;

  try {
    const filter = resolve();
    if (!filter.enabled) return null;
    const subset = filter.idsForFramework(framework);
    return subset.length > 0 ? subset : null;
  } catch {
    return null;
  }
}

function recordHaystack(record) {
  const parts = [record.testCaseId, record.fullTitle, record.title];
  if (Array.isArray(record.titlePath)) parts.push(record.titlePath.join(' > '));
  return parts.filter(Boolean).join(' ');
}

function recordMatchesAllowedId(record, allowedIds, framework) {
  const allow = new Set(allowedIds.map((id) => id.toUpperCase()));
  const explicitId = record.testCaseId ? String(record.testCaseId).trim().toUpperCase() : '';
  if (explicitId && allow.has(explicitId)) return true;

  const haystack = recordHaystack(record).toUpperCase();

  for (const id of allow) {
    if (haystack.includes(id)) return true;
  }

  const { extractAutomationIds } = require('./reporters/records.cjs');
  const regex = framework && framework.tcIdRegexCompiled;
  const found = extractAutomationIds(haystack, regex);
  return found.some((id) => allow.has(id.toUpperCase()));
}

/** Keep only rows for test-case IDs in the active filter (incl. runtime skips within that set). */
function filterRecordsForCqm(records, framework) {
  if (!Array.isArray(records) || records.length === 0) return records;

  const allowedIds = allowedIdsForFramework(framework);
  if (!allowedIds || allowedIds.length === 0) return records;

  return records.filter((record) => recordMatchesAllowedId(record, allowedIds, framework));
}

/** Android TC-MOBILE-001–099 vs iOS TC-MOBILE-100+ (boilerplate convention). */
function mobileTargetForIds(mobileIds) {
  if (!Array.isArray(mobileIds) || mobileIds.length === 0) return null;

  let android = false;
  let ios = false;
  for (const raw of mobileIds) {
    const id = String(raw).trim().toUpperCase();
    const match = /^TC-MOBILE-(\d+)$/.exec(id);
    if (!match) continue;
    const num = Number(match[1]);
    if (num >= 100) ios = true;
    else android = true;
  }

  if (android && ios) return 'both';
  if (ios) return 'ios';
  if (android) return 'android';
  return null;
}

module.exports = {
  FILTER_ENABLED,
  resolve,
  isEnabled,
  isActiveForCqm,
  parseFile,
  idsForFramework,
  filterMappingKeys,
  buildGrepPattern,
  allowedIdsForFramework,
  filterRecordsForCqm,
  mobileTargetForIds,
  DEFAULT_FILE
};
