import { reqresApiKey, reqresBaseUrl, requestTimeoutMs } from '../settings.js';

export class ReqresClient {
  constructor(options = {}) {
    this.baseUrl = (options.baseUrl ?? reqresBaseUrl()).replace(/\/+$/, '');
    this.apiKey = options.apiKey ?? reqresApiKey();
  }

  listUsers(params = {}) {
    return this.request('GET', '/api/users', { query: params });
  }

  getUser(userId) {
    return this.request('GET', `/api/users/${userId}`);
  }

  createUser(payload) {
    return this.request('POST', '/api/users', { body: payload });
  }

  updateUser(userId, payload) {
    return this.request('PUT', `/api/users/${userId}`, { body: payload });
  }

  patchUser(userId, payload) {
    return this.request('PATCH', `/api/users/${userId}`, { body: payload });
  }

  deleteUser(userId) {
    return this.request('DELETE', `/api/users/${userId}`);
  }

  listResources(params = {}) {
    return this.request('GET', '/api/unknown', { query: params });
  }

  getResource(resourceId) {
    return this.request('GET', `/api/unknown/${resourceId}`);
  }

  register(payload) {
    return this.request('POST', '/api/register', { body: payload });
  }

  login(payload) {
    return this.request('POST', '/api/login', { body: payload });
  }

  async request(method, path, options = {}) {
    const url = new URL(`${this.baseUrl}${path}`);
    for (const [key, value] of Object.entries(options.query ?? {})) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), requestTimeoutMs());
    const headers = this.headers(Boolean(options.body));
    const startedAt = performance.now();

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal
      });
      const durationMs = performance.now() - startedAt;
      const text = await response.text();
      return {
        status: response.status,
        headers: response.headers,
        body: this.parseBody(text),
        text,
        durationMs,
        method,
        path: `${url.pathname}${url.search}`,
        url: url.toString()
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  headers(hasJsonBody) {
    const headers = {
      Accept: 'application/json'
    };
    if (hasJsonBody) {
      headers['Content-Type'] = 'application/json';
    }
    if (this.apiKey) {
      headers['x-api-key'] = this.apiKey;
    }
    return headers;
  }

  parseBody(text) {
    if (!text) {
      return undefined;
    }
    return JSON.parse(text);
  }
}
