import Ajv from 'ajv';
import { expect } from 'vitest';
import { maxResponseTimeMs } from '../../config/settings.js';
import { recordAssertion } from '../evidence/testEvidence.js';

const ajv = new Ajv({ allErrors: true });
const SERVER_GENERATED_KEYS = new Set(['id', 'createdAt', 'updatedAt', 'token']);

function display(value) {
  if (value === undefined) {
    return 'undefined';
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
}

export function assertStatus(response, expectedStatus) {
  recordAssertion({
    name: 'assertStatus',
    expected: expectedStatus,
    actual: response.status,
    message: `${response.method} ${response.path}`
  });
  expect(
    response.status,
    `${response.method} ${response.path} returned ${response.status}: ${response.text.slice(0, 500)}`
  ).toBe(expectedStatus);
}

export function assertJsonContentType(response) {
  const contentType = response.headers.get('content-type') ?? '';
  recordAssertion({
    name: 'assertJsonContentType',
    expected: 'application/json',
    actual: contentType,
    message: `${response.method} ${response.path}`
  });
  expect(contentType, `${response.method} ${response.path} Content-Type`).toMatch(/^application\/json\b/);
}

export function assertResponseTime(response, maxMs = maxResponseTimeMs()) {
  recordAssertion({
    name: 'assertResponseTime',
    expected: `<= ${maxMs}ms`,
    actual: `${Math.round(response.durationMs)}ms`,
    message: `${response.method} ${response.path}`
  });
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
    recordAssertion({
      name: 'assertRequestEchoedInResponse',
      expected: display(value),
      actual: display(body[key]),
      message: `field '${key}' echoed in response`
    });
    expect(body, `response body should include '${key}'`).toHaveProperty(key);
    expect(body[key], `response should echo '${key}'`).toEqual(value);
  }
}

export function validateSchema(body, schema) {
  const validate = ajv.compile(schema);
  const isValid = validate(body);
  recordAssertion({
    name: 'validateSchema',
    expected: 'schema valid',
    actual: isValid ? 'schema valid' : formatSchemaErrors(validate.errors),
    message: 'JSON Schema contract'
  });
  expect(isValid, formatSchemaErrors(validate.errors)).toBe(true);
}

export function assertSchema(response, schema) {
  validateSchema(response.body, schema);
}

export function asObject(value) {
  recordAssertion({
    name: 'asObject',
    expected: 'object (non-null, non-array)',
    actual: Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value,
    message: 'response body shape'
  });
  expect(value, 'response body should be a JSON object').toBeTypeOf('object');
  expect(value, 'response body should not be null').not.toBeNull();
  expect(Array.isArray(value), 'response body should not be an array').toBe(false);
  return value;
}

export function asArray(value) {
  recordAssertion({
    name: 'asArray',
    expected: 'array',
    actual: Array.isArray(value) ? 'array' : typeof value,
    message: 'value is array'
  });
  expect(Array.isArray(value), 'value should be an array').toBe(true);
  return value;
}

export function expectIsoTimestamp(value) {
  const parsed = Date.parse(typeof value === 'string' ? value : '');
  recordAssertion({
    name: 'expectIsoTimestamp',
    expected: 'ISO-8601 timestamp string',
    actual: display(value),
    message: `parseable: ${!Number.isNaN(parsed)}`
  });
  expect(value, 'timestamp should be a string').toBeTypeOf('string');
  expect(Number.isNaN(parsed), `timestamp should parse as ISO-8601: ${String(value)}`).toBe(false);
}

function formatSchemaErrors(errors) {
  if (!errors?.length) {
    return 'schema validation failed';
  }
  return errors
    .map((error) => `${error.instancePath || '/'} ${error.message ?? 'schema error'}`)
    .join('; ');
}
