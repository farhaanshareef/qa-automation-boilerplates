import { FIRST_PAGE } from '../config/usersConstants.js';

/**
 * Build query params for GET /api/users (Reqres server-side pagination only).
 *
 * @param {number | { page?: number, perPage?: number, delay?: number }} pageOrOptions
 */
export function usersListQuery(pageOrOptions = FIRST_PAGE) {
  if (typeof pageOrOptions === 'object' && pageOrOptions !== null) {
    const { page = FIRST_PAGE, perPage, delay } = pageOrOptions;
    const query = { page };
    if (perPage !== undefined) {
      query.per_page = perPage;
    }
    if (delay !== undefined) {
      query.delay = delay;
    }
    return query;
  }
  return { page: pageOrOptions };
}

/** @param {unknown} responseBody */
export function extractUsersList(responseBody) {
  if (!responseBody || typeof responseBody !== 'object' || Array.isArray(responseBody)) {
    throw new TypeError('users list response body must be a JSON object');
  }
  const body = /** @type {Record<string, unknown>} */ (responseBody);
  const data = Array.isArray(body.data) ? body.data : [];
  return {
    page: Number(body.page),
    perPage: Number(body.per_page),
    total: Number(body.total),
    totalPages: Number(body.total_pages),
    users: data
  };
}
