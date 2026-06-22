export const USERS = '/api/users';

export function userById(userId) {
  return `${USERS}/${userId}`;
}
