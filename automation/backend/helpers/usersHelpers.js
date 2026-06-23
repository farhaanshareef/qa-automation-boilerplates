import { USERS } from '../all-endpoints/users.endpoints.js';

export { usersListQuery } from '../utils/usersListHelpers.js';

/** @helpers — path builders and disposable setup for users module. */

export function usersListPath() {
  return USERS;
}

export function userPath(userId) {
  return `${USERS}/${userId}`;
}

export { getCreatedUserId, requireCreatedUserId, setCreatedUserId } from '../config/usersRuntime.js';
