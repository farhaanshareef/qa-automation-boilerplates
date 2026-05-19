'use strict';

// Single TestRail v2 HTTP client used by every sub-framework. Supersedes the
// three near-identical copies that used to live in Backend-Automation,
// OrangeHRM-Automation, and Mobile-Automation. Capabilities are the UNION
// of what each framework needed:
//
//   - retries with exponential-ish backoff on 429/5xx/network errors
//   - suite-aware get_sections / get_cases (mobile needed suite_id)
//   - delete_case (Backend prune script)
//   - structured error messages with status + body

const axios = require('axios');

const DEFAULT_RETRIES = 2;
const DEFAULT_TIMEOUT_MS = 30000;
const BACKOFF_MS = 500;

class TestRailClient {
  constructor(arg, username, password, options = {}) {
    // Accept BOTH styles:
    //   new TestRailClient({ url, username, password, retries, timeoutMs })
    //   new TestRailClient(baseUrl, username, password)
    let opts;
    if (arg && typeof arg === 'object') {
      opts = arg;
    } else {
      opts = { url: arg, username, password, ...options };
    }

    if (!opts.url) throw new Error('TestRailClient: url is required');

    this.url = String(opts.url).replace(/\/+$/, '');
    this.retries = Number.isFinite(opts.retries) ? opts.retries : DEFAULT_RETRIES;
    this.http = axios.create({
      baseURL: `${this.url}/index.php?/api/v2`,
      auth: { username: opts.username, password: opts.password },
      timeout: Number.isFinite(opts.timeoutMs) ? opts.timeoutMs : DEFAULT_TIMEOUT_MS,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async _request(method, endpoint, body) {
    let lastError;
    const upperMethod = String(method).toUpperCase();
    const cleanEndpoint = `/${String(endpoint).replace(/^\/+/, '')}`;

    for (let attempt = 0; attempt <= this.retries; attempt += 1) {
      try {
        const response = await this.http.request({
          method: upperMethod,
          url: cleanEndpoint,
          data: body
        });
        return response.data;
      } catch (error) {
        lastError = error;
        if (attempt === this.retries || !shouldRetry(error)) break;
        await delay(BACKOFF_MS * (attempt + 1));
      }
    }

    throw toError(upperMethod, cleanEndpoint, lastError);
  }

  // ---- projects ----------------------------------------------------------

  async getProjects() {
    const data = await this._request('GET', 'get_projects');
    return Array.isArray(data) ? data : data.projects || [];
  }

  async getProjectByName(projectName) {
    const projects = await this.getProjects();
    const target = String(projectName || '').toLowerCase();
    return projects.find((project) => String(project.name).toLowerCase() === target);
  }

  // ---- sections ----------------------------------------------------------

  async getSections(projectId, suiteId) {
    const suffix = suiteId ? `&suite_id=${suiteId}` : '';
    const data = await this._request('GET', `get_sections/${projectId}${suffix}`);
    return Array.isArray(data) ? data : data.sections || [];
  }

  async addSection(projectId, payloadOrName) {
    const payload = typeof payloadOrName === 'string' ? { name: payloadOrName } : payloadOrName;
    return this._request('POST', `add_section/${projectId}`, payload);
  }

  // ---- cases -------------------------------------------------------------

  async getCases(projectId, suiteId) {
    const suffix = suiteId ? `&suite_id=${suiteId}` : '';
    const data = await this._request('GET', `get_cases/${projectId}${suffix}`);
    return Array.isArray(data) ? data : data.cases || [];
  }

  async addCase(sectionId, payload) {
    return this._request('POST', `add_case/${sectionId}`, payload);
  }

  async updateCase(caseId, payload) {
    return this._request('POST', `update_case/${caseId}`, payload);
  }

  async deleteCase(caseId) {
    return this._request('POST', `delete_case/${caseId}`);
  }

  // ---- runs + results ----------------------------------------------------

  async addRun(projectId, payload) {
    return this._request('POST', `add_run/${projectId}`, payload);
  }

  async addResultsForCases(runId, results) {
    return this._request('POST', `add_results_for_cases/${runId}`, { results });
  }
}

function shouldRetry(error) {
  const status = error.response && error.response.status;
  return !status || status >= 500 || status === 429;
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function toError(method, endpoint, error) {
  const status = (error.response && error.response.status) || 'NO_STATUS';
  const details =
    error.response && error.response.data
      ? JSON.stringify(error.response.data)
      : error.message || String(error);
  return new Error(`TestRail API ${method} ${endpoint} failed: ${status} ${details}`);
}

module.exports = TestRailClient;
module.exports.TestRailClient = TestRailClient;
module.exports.default = TestRailClient;
