import { expect } from 'vitest';
import { asObject } from './coreAssertions.js';
import { recordAssertion } from '../evidence/testEvidence.js';
import { extractUsersList } from '../usersListHelpers.js';

export function assertPaginationMeta(responseBody, expected = {}) {
  const list = extractUsersList(responseBody);
  const checks = [
    ['page', expected.page],
    ['perPage', expected.perPage],
    ['total', expected.total],
    ['totalPages', expected.totalPages]
  ];

  for (const [field, expectedValue] of checks) {
    if (expectedValue === undefined) {
      continue;
    }
    recordAssertion({
      name: `assertPaginationMeta.${field}`,
      expected: expectedValue,
      actual: list[field],
      message: 'pagination metadata'
    });
    expect(list[field], `pagination ${field}`).toBe(expectedValue);
  }

  if (expected.maxDataLength !== undefined) {
    recordAssertion({
      name: 'assertPaginationMeta.maxDataLength',
      expected: `<= ${expected.maxDataLength}`,
      actual: list.users.length,
      message: 'data array length'
    });
    expect(list.users.length, 'data array length').toBeLessThanOrEqual(expected.maxDataLength);
  }

  return list;
}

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
