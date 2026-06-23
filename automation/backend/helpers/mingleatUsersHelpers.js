import { MINGLEAT_USERS_V1 } from '../all-endpoints/mingleat.endpoints.js';
import {
  MINGLEAT_FIRST_PAGE,
  MINGLEAT_PAGE_SIZE_DEFAULT
} from '../config/mingleatUsersConstants.js';

/**
 * Build query params for GET /api/v1/users.
 *
 * @param {{
 *   page?: number,
 *   pageSize?: number,
 *   q?: string,
 *   roleIds?: string[] | string,
 *   statuses?: string[] | string,
 *   sortBy?: string,
 *   sortOrder?: string
 * }} [options]
 */
export function mingleatUsersListQuery(options = {}) {
  const {
    page = MINGLEAT_FIRST_PAGE,
    pageSize = MINGLEAT_PAGE_SIZE_DEFAULT,
    q,
    roleIds,
    statuses,
    sortBy,
    sortOrder
  } = options;

  const query = { page, pageSize };
  if (q !== undefined && q !== '') {
    query.q = q;
  }
  if (roleIds !== undefined && roleIds !== '') {
    query.roleIds = Array.isArray(roleIds) ? roleIds.join(',') : roleIds;
  }
  if (statuses !== undefined && statuses !== '') {
    query.statuses = Array.isArray(statuses) ? statuses.join(',') : statuses;
  }
  if (sortBy) {
    query.sortBy = sortBy;
  }
  if (sortOrder) {
    query.sortOrder = sortOrder;
  }
  return query;
}

export function mingleatUsersListPath() {
  return MINGLEAT_USERS_V1;
}
