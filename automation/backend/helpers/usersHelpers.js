import { LIST_PAGE } from '../config/usersConstants.js';
import { USERS } from '../all-endpoints/users.endpoints.js';

/** @helpers — path builders and disposable setup for users module. */
export function usersListQuery(page = LIST_PAGE) {
  return { page };
}

export function usersListPath() {
  return USERS;
}

export function userPath(userId) {
  return `${USERS}/${userId}`;
}

export { getCreatedUserId, requireCreatedUserId, setCreatedUserId } from '../config/usersRuntime.js';
