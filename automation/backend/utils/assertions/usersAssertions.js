import { expect } from 'vitest';
import { asObject } from './coreAssertions.js';
import { recordAssertion } from '../evidence/testEvidence.js';

export function assertUserBody(responseBody, expectedId) {
  const body = asObject(responseBody);
  const data = asObject(body.data);
  recordAssertion({
    name: 'assertUserBody.id',
    expected: expectedId,
    actual: data.id,
    message: 'user id matches'
  });
  expect(data.id).toBe(expectedId);
  expect(data.email).toBeTypeOf('string');
  expect(data.first_name).toBeTypeOf('string');
  expect(data.last_name).toBeTypeOf('string');
  expect(data.avatar).toBeTypeOf('string');
}
