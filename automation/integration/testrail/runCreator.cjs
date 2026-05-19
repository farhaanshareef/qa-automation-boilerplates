'use strict';

// Creates a TestRail run scoped to a specific project. Supports both
// single-framework (caseIds == that framework's mapping values) and combined
// (caseIds == union of every framework sharing the same project id) modes.

class RunCreator {
  constructor({ client, projectId, mappingStore, runName, environment, suiteId, baseUrl }) {
    if (!client) throw new Error('RunCreator: client is required');
    if (!projectId) throw new Error('RunCreator: projectId is required');
    this.client = client;
    this.projectId = projectId;
    this.mappingStore = mappingStore;
    this.runName = runName || 'Automated Run';
    this.environment = environment || 'local';
    this.suiteId = suiteId;
    this.baseUrl = baseUrl ? String(baseUrl).replace(/\/+$/, '') : '';
  }

  async createRun(caseIds, options = {}) {
    if (!Array.isArray(caseIds) || caseIds.length === 0) {
      throw new Error('RunCreator.createRun: caseIds is empty');
    }

    const runName = options.runName || this._buildRunName(options.label);
    const payload = {
      name: runName,
      include_all: false,
      case_ids: [...new Set(caseIds.map((id) => Number(id) || id))]
    };
    if (this.suiteId) payload.suite_id = this.suiteId;

    const run = await this.client.addRun(this.projectId, payload);
    if (!run || !run.id) {
      throw new Error(`add_run returned no id. Response: ${JSON.stringify(run)}`);
    }

    const runUrl = run.url || (this.baseUrl ? `${this.baseUrl}/index.php?/runs/view/${run.id}` : '');
    const ctx = {
      runId: run.id,
      runUrl,
      runName,
      projectId: this.projectId,
      caseIds: payload.case_ids,
      createdAt: new Date().toISOString()
    };
    if (this.mappingStore) this.mappingStore.saveRunContext(ctx);
    return ctx;
  }

  _buildRunName(label) {
    const stamp = new Date().toISOString().replace('T', ' ').replace(/\..+/, '');
    const labelPart = label ? ` - ${label}` : '';
    return `${this.runName}${labelPart} - ${this.environment} - ${stamp}`;
  }
}

module.exports = RunCreator;
module.exports.RunCreator = RunCreator;
