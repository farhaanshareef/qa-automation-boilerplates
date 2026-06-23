import { expect } from 'vitest';
import { recordAssertion } from '../evidence/testEvidence.js';
import {
  allItemsMatchSearchTerm,
  extractMingleatUsersList,
  getMingleatFullNames,
  isNameListSorted
} from '../mingleatUsersListHelpers.js';

/**
 * @param {unknown} responseBody
 * @param {{
 *   page?: number,
 *   pageSize?: number,
 *   totalRecords?: number,
 *   totalPages?: number,
 *   maxItemCount?: number,
 *   minItemCount?: number
 * }} [expected]
 */
export function assertMingleatPagination(responseBody, expected = {}) {
  const list = extractMingleatUsersList(responseBody);

  recordAssertion({
    name: 'assertMingleatPagination.success',
    expected: true,
    actual: list.success,
    message: 'success flag'
  });
  expect(list.success, 'success should be true').toBe(true);

  const checks = [
    ['page', expected.page],
    ['pageSize', expected.pageSize],
    ['totalRecords', expected.totalRecords],
    ['totalPages', expected.totalPages]
  ];

  for (const [field, expectedValue] of checks) {
    if (expectedValue === undefined) {
      continue;
    }
    recordAssertion({
      name: `assertMingleatPagination.${field}`,
      expected: expectedValue,
      actual: list[field],
      message: 'pagination metadata'
    });
    expect(list[field], `pagination ${field}`).toBe(expectedValue);
  }

  if (expected.maxItemCount !== undefined) {
    expect(list.items.length, 'items length').toBeLessThanOrEqual(expected.maxItemCount);
  }
  if (expected.minItemCount !== undefined) {
    expect(list.items.length, 'items length').toBeGreaterThanOrEqual(expected.minItemCount);
  }

  return list;
}

/**
 * @param {unknown} responseBody
 * @param {'asc' | 'desc'} direction
 */
export function assertMingleatServerSortedByName(responseBody, direction) {
  const list = assertMingleatPagination(responseBody);
  const names = getMingleatFullNames(list.items);
  const sorted = isNameListSorted(names, direction);

  recordAssertion({
    name: 'assertMingleatServerSortedByName',
    expected: `${direction} by fullName`,
    actual: names.slice(0, 5),
    message: 'server-side sort order'
  });
  expect(sorted, `items should be sorted ${direction} by name`).toBe(true);
  return list;
}

/**
 * @param {unknown} responseBody
 * @param {string} searchTerm
 */
export function assertMingleatSearchResults(responseBody, searchTerm) {
  const list = assertMingleatPagination(responseBody);
  const matches = allItemsMatchSearchTerm(list.items, searchTerm);

  recordAssertion({
    name: 'assertMingleatSearchResults',
    expected: `all rows match "${searchTerm}"`,
    actual: getMingleatFullNames(list.items),
    message: 'search filter'
  });
  expect(matches, `every item should match search term "${searchTerm}"`).toBe(true);
  return list;
}

/** @param {unknown} responseBody */
export function assertMingleatEmptySearch(responseBody) {
  const list = assertMingleatPagination(responseBody, {
    totalRecords: 0,
    totalPages: 0,
    maxItemCount: 0
  });
  expect(list.items, 'items should be empty').toHaveLength(0);
  return list;
}

/**
 * @param {unknown} responseBody
 * @param {string} status
 */
export function assertMingleatItemsHaveStatus(responseBody, status) {
  const list = assertMingleatPagination(responseBody);
  for (const item of list.items) {
    expect(item.status, `user ${item.id} status`).toBe(status);
  }
  return list;
}

/** @param {unknown} responseBody */
export function assertMingleatValidationError(responseBody) {
  const body = /** @type {Record<string, unknown>} */ (responseBody);
  expect(body.success, 'success should be false').toBe(false);
  const error = /** @type {Record<string, unknown>} */ (body.error ?? {});
  expect(error.code, 'validation error code').toBe('ERR_VALIDATION');
  return body;
}
