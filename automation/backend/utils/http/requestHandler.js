import { reqresApiKey, reqresBaseUrl, requestTimeoutMs } from '../../config/settings.js';
import { recordRequest } from '../evidence/testEvidence.js';

function buildHeaders(hasJsonBody, { apiKey, bearerToken } = {}) {
  const headers = { Accept: 'application/json' };
  if (hasJsonBody) {
    headers['Content-Type'] = 'application/json';
  }
  if (bearerToken) {
    headers.Authorization = `Bearer ${bearerToken}`;
  }
  if (apiKey) {
    headers['x-api-key'] = apiKey;
  }
  return headers;
}

function parseBody(text) {
  if (!text) {
    return undefined;
  }
  return JSON.parse(text);
}

/**
 * HTTP transport — single entry for live API calls and evidence capture.
 */
export async function sendRequest({
  method,
  path,
  query = {},
  body,
  baseUrl = reqresBaseUrl(),
  apiKey = reqresApiKey(),
  bearerToken
}) {
  const url = new URL(`${baseUrl.replace(/\/+$/, '')}${path}`);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      url.searchParams.set(key, String(value));
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), requestTimeoutMs());
  const startedAt = performance.now();

  try {
    const response = await fetch(url, {
      method,
      headers: buildHeaders(Boolean(body), { apiKey, bearerToken }),
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal
    });
    const durationMs = performance.now() - startedAt;
    const text = await response.text();
    const normalized = {
      status: response.status,
      headers: response.headers,
      body: parseBody(text),
      text,
      durationMs,
      method,
      path: `${url.pathname}${url.search}`,
      url: url.toString()
    };

    recordRequest({
      method,
      path: normalized.path,
      query,
      payload: body ?? null,
      response: normalized
    });

    return normalized;
  } finally {
    clearTimeout(timeout);
  }
}

export async function get(path, options = {}) {
  return sendRequest({ method: 'GET', path, ...options });
}

export async function post(path, body, options = {}) {
  return sendRequest({ method: 'POST', path, body, ...options });
}

export async function put(path, body, options = {}) {
  return sendRequest({ method: 'PUT', path, body, ...options });
}

export async function del(path, options = {}) {
  return sendRequest({ method: 'DELETE', path, ...options });
}
