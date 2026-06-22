const fs = require('node:fs');
const path = require('node:path');

const AUTOMATION_PATH_PATTERN = /automation\/backend\//;

/**
 * Parse testcases/TRACEABILITY.md and return TC-IDs with a real backend automation path.
 * @param {string} traceabilityPath absolute path to TRACEABILITY.md
 * @returns {Set<string>}
 */
function loadAutomatedCaseIds(traceabilityPath) {
  const automated = new Set();

  if (!fs.existsSync(traceabilityPath)) {
    return automated;
  }

  const lines = fs.readFileSync(traceabilityPath, 'utf8').split(/\r?\n/);

  for (const line of lines) {
    if (!line.trim().startsWith('| TC-')) {
      continue;
    }

    const cells = line
      .split('|')
      .map((cell) => cell.trim())
      .filter((cell) => cell.length > 0);

    if (cells.length < 4) {
      continue;
    }

    const [tcId, , , automationPath] = cells;
    const normalisedPath = (automationPath || '').toLowerCase();
    if (
      normalisedPath &&
      normalisedPath !== 'tbd' &&
      !normalisedPath.includes('backlog') &&
      AUTOMATION_PATH_PATTERN.test(automationPath)
    ) {
      automated.add(tcId);
    }
  }

  return automated;
}

function defaultTraceabilityPath(layerRoot) {
  return path.resolve(layerRoot, '..', '..', 'testcases', 'TRACEABILITY.md');
}

module.exports = { loadAutomatedCaseIds, defaultTraceabilityPath };
