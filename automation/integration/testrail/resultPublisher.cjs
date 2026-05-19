'use strict';

// Posts an array of TestRail result rows to a single run via
// /add_results_for_cases. The client surface is small enough that this is a
// one-method class — kept as its own module for symmetry with the importer
// and the run creator, and so reporters/CLIs share the rejection-detection
// helper.

class ResultPublisher {
  constructor({ client, runId }) {
    if (!client) throw new Error('ResultPublisher: client is required');
    if (!runId) throw new Error('ResultPublisher: runId is required');
    this.client = client;
    this.runId = runId;
  }

  async publish(results) {
    if (!Array.isArray(results) || results.length === 0) return null;
    const response = await this.client.addResultsForCases(this.runId, results);
    assertAddResultsOk(response);
    return response;
  }
}

function assertAddResultsOk(data) {
  if (data == null) return;
  const rows = Array.isArray(data) ? data : data.results;
  if (!Array.isArray(rows) || rows.length === 0) return;

  const rejected = rows.filter((row) => row && typeof row.error === 'string' && row.error.length > 0);
  if (rejected.length === 0) return;

  const sample = rejected
    .slice(0, 3)
    .map((row) => `${row.case_id ?? '?'}: ${row.error}`)
    .join('; ');
  throw new Error(
    `TestRail add_results_for_cases rejected ${rejected.length}/${rows.length} row(s). Examples: ${sample}`
  );
}

module.exports = ResultPublisher;
module.exports.ResultPublisher = ResultPublisher;
module.exports.assertAddResultsOk = assertAddResultsOk;
