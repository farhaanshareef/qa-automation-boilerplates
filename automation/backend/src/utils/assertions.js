import Ajv from 'ajv';
import { expect } from 'vitest';
import { maxResponseTimeMs } from '../settings.js';

const ajv = new Ajv({ allErrors: true });
const SERVER_GENERATED_KEYS = new Set(['id', 'createdAt', 'updatedAt', 'token']);

export function assertStatus(response, expectedStatus) {
  expect(
    response.status,
    `${response.method} ${response.path} returned ${response.status}: ${response.text.slice(0, 500)}`
  ).toBe(expectedStatus);
}

export function assertJsonContentType(response) {
  const contentType = response.headers.get('content-type') ?? '';
  expect(contentType, `${response.method} ${response.path} Content-Type`).toMatch(/^application\/json\b/);
}

export function assertResponseTime(response, maxMs = maxResponseTimeMs()) {
  expect(
    response.durationMs,
    `${response.method} ${response.path} took ${response.durationMs.toFixed(0)}ms`
  ).toBeLessThanOrEqual(maxMs);
}

export function assertRequestEchoedInResponse(payload, response, ignore = []) {
  const body = asObject(response.body);
  const ignored = new Set([...SERVER_GENERATED_KEYS, ...ignore]);

  for (const [key, value] of Object.entries(payload)) {
    if (ignored.has(key)) {
      continue;
    }
    expect(body, `response body should include '${key}'`).toHaveProperty(key);
    expect(body[key], `response should echo '${key}'`).toEqual(value);
  }
}

export function assertSchema(response, schema) {
  const validate = ajv.compile(schema);
  const isValid = validate(response.body);
  expect(isValid, formatSchemaErrors(validate.errors)).toBe(true);
}

export function asObject(value) {
  expect(value, 'response body should be a JSON object').toBeTypeOf('object');
  expect(value, 'response body should not be null').not.toBeNull();
  expect(Array.isArray(value), 'response body should not be an array').toBe(false);
  return value;
}

export function asArray(value) {
  expect(Array.isArray(value), 'value should be an array').toBe(true);
  return value;
}

export function expectIsoTimestamp(value) {
  expect(value, 'timestamp should be a string').toBeTypeOf('string');
  const parsed = Date.parse(value);
  expect(Number.isNaN(parsed), `timestamp should parse as ISO-8601: ${String(value)}`).toBe(false);
}

function formatSchemaErrors(errors) {
  if (!errors?.length) {
    return 'schema validation failed';
  }
  return errors.map((error) => `${error.instancePath || '/'} ${error.message ?? 'schema error'}`).join('; ');
}
