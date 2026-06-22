/** Runtime user ids produced during tests (not committed — worker-local). */
let createdUserId = null;

export function setCreatedUserId(id) {
  createdUserId = id;
}

export function getCreatedUserId() {
  return createdUserId;
}

export function requireCreatedUserId() {
  if (createdUserId === null || createdUserId === undefined || createdUserId === '') {
    throw new Error(
      'createdUserId is not set. Run TC-REQRES-009 (POST /api/users) first in this sequential chain.'
    );
  }
  return createdUserId;
}

export function resetCreatedUserId() {
  createdUserId = null;
}
