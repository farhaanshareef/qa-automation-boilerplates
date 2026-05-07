'use strict';

// Thin axios-backed TestRail v2 API client. Mirrors the surface of the API
// methods used by the reporter + CLIs (no full SDK).

const axios = require('axios');

class TestRailClient {
  constructor(baseUrl, username, password) {
    if (!baseUrl) throw new Error('TestRailClient: baseUrl is required');
    this.client = axios.create({
      baseURL: `${baseUrl.replace(/\/+$/, '')}/index.php?/api/v2`,
      auth: { username, password },
      timeout: 30000,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async _request(method, endpoint, data) {
    try {
      const res = await this.client.request({
        method,
        url: `/${endpoint.replace(/^\//, '')}`,
        data
      });
      return res.data;
    } catch (err) {
      const msg =
        err.response && err.response.data
          ? `TestRail ${method} ${endpoint} -> HTTP ${err.response.status}: ${JSON.stringify(err.response.data)}`
          : `TestRail ${method} ${endpoint} failed: ${err.message}`;
      throw new Error(msg);
    }
  }

  // ---- sections -----------------------------------------------------------

  getSections(projectId, suiteId) {
    const suffix = suiteId ? `&suite_id=${suiteId}` : '';
    return this._request('get', `get_sections/${projectId}${suffix}`);
  }

  addSection(projectId, payload) {
    return this._request('post', `add_section/${projectId}`, payload);
  }

  // ---- cases --------------------------------------------------------------

  getCases(projectId, suiteId) {
    const suffix = suiteId ? `&suite_id=${suiteId}` : '';
    return this._request('get', `get_cases/${projectId}${suffix}`);
  }

  addCase(sectionId, payload) {
    return this._request('post', `add_case/${sectionId}`, payload);
  }

  updateCase(caseId, payload) {
    return this._request('post', `update_case/${caseId}`, payload);
  }

  // ---- runs + results -----------------------------------------------------

  addRun(projectId, payload) {
    return this._request('post', `add_run/${projectId}`, payload);
  }

  addResultsForCases(runId, results) {
    return this._request('post', `add_results_for_cases/${runId}`, { results });
  }
}

module.exports = TestRailClient;
