/**
 * Parse Mingleat GET /api/v1/users list envelope.
 *
 * @param {unknown} responseBody
 */
export function extractMingleatUsersList(responseBody) {
  if (!responseBody || typeof responseBody !== 'object' || Array.isArray(responseBody)) {
    throw new TypeError('Mingleat users list response body must be a JSON object');
  }

  const body = /** @type {Record<string, unknown>} */ (responseBody);
  const data = body.data && typeof body.data === 'object' && !Array.isArray(body.data)
    ? /** @type {Record<string, unknown>} */ (body.data)
    : {};
  const pagination = data.pagination && typeof data.pagination === 'object' && !Array.isArray(data.pagination)
    ? /** @type {Record<string, unknown>} */ (data.pagination)
    : {};
  const items = Array.isArray(data.items) ? data.items : [];

  return {
    success: Boolean(body.success),
    items,
    page: Number(pagination.page),
    pageSize: Number(pagination.pageSize),
    totalRecords: Number(pagination.totalRecords),
    totalPages: Number(pagination.totalPages)
  };
}

/** @param {Array<Record<string, unknown>>} items */
export function getMingleatFullNames(items) {
  return items.map((item) => String(item.fullName ?? ''));
}

/**
 * @param {string[]} names
 * @param {'asc' | 'desc'} direction
 */
export function isNameListSorted(names, direction) {
  const sorted = [...names].sort((left, right) =>
    left.localeCompare(right, undefined, { sensitivity: 'base' })
  );
  const expected = direction === 'desc' ? sorted.reverse() : sorted;
  return names.length === expected.length && names.every((name, index) => name === expected[index]);
}

/**
 * @param {Array<Record<string, unknown>>} items
 * @param {string} searchTerm
 */
export function allItemsMatchSearchTerm(items, searchTerm) {
  const needle = searchTerm.trim().toLowerCase();
  if (!needle) {
    return items.length === 0;
  }
  return items.every((item) => {
    const fullName = String(item.fullName ?? '').toLowerCase();
    const email = String(item.email ?? '').toLowerCase();
    return fullName.includes(needle) || email.includes(needle);
  });
}
