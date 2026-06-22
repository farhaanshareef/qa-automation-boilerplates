/** In-memory evidence for the active Vitest test (worker-local). */

function emptyEvidence() {
  return {
    requests: [],
    assertions: []
  };
}

let current = emptyEvidence();

export function resetEvidence() {
  current = emptyEvidence();
}

export function getEvidence() {
  return structuredClone(current);
}

export function recordRequest({ method, path, query, payload, response }) {
  current.requests.push({
    method,
    path,
    query: query ?? {},
    payload: payload ?? null,
    response: {
      status: response.status,
      durationMs: Math.round(response.durationMs),
      headers: sanitizeHeaders(response.headers),
      body: response.body,
      text: response.text
    }
  });
}

export function recordAssertion({ name, expected, actual, message, passed = true }) {
  current.assertions.push({
    name,
    expected,
    actual,
    message: message ?? '',
    passed
  });
}

function sanitizeHeaders(headers) {
  const out = {};
  if (!headers || typeof headers.forEach !== 'function') {
    return out;
  }
  headers.forEach((value, key) => {
    if (key.toLowerCase() === 'x-api-key' || key.toLowerCase() === 'authorization') {
      out[key] = '[REDACTED]';
    } else {
      out[key] = value;
    }
  });
  return out;
}
