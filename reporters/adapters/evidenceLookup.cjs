'use strict';

/**
 * Normalize Vitest full names so evidence saved in workers matches HTML report rows.
 * Strips optional file-path prefixes (Vitest 4 testCase.fullName vs getFullName(task)).
 *
 * @param {string} key
 * @returns {string}
 */
function normalizeTestKey(key) {
  if (!key) return '';
  return String(key)
    .replace(/^[^>]*[/\\][^>]*\.test\.(?:js|ts|tsx|jsx)[^>]*>\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * @param {Map<string, unknown>} store
 * @param {string} fullTitle
 * @returns {unknown}
 */
function lookupEvidence(store, fullTitle) {
  if (!store || typeof store.get !== 'function' || !fullTitle) {
    return undefined;
  }

  const direct = store.get(fullTitle);
  if (direct !== undefined) {
    return direct;
  }

  const normalized = normalizeTestKey(fullTitle);
  if (normalized) {
    const byNorm = store.get(normalized);
    if (byNorm !== undefined) {
      return byNorm;
    }
  }

  for (const [key, value] of store.entries()) {
    const normKey = normalizeTestKey(key);
    if (normKey === normalized || key === fullTitle || key.endsWith(fullTitle) || fullTitle.endsWith(normKey)) {
      return value;
    }
  }

  return undefined;
}

/**
 * @param {Map<string, unknown>} map
 * @param {string} testKey
 * @param {unknown} value
 */
function indexEvidenceKey(map, testKey, value) {
  if (!testKey) return;
  map.set(testKey, value);
  const normalized = normalizeTestKey(testKey);
  if (normalized && normalized !== testKey) {
    map.set(normalized, value);
  }
}

module.exports = {
  normalizeTestKey,
  lookupEvidence,
  indexEvidenceKey,
};
