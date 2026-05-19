export const CREATE_USER_PAYLOAD = {
  name: 'Vettel',
  job: 'leader'
};

export const UPDATE_USER_PAYLOAD = {
  name: 'morpheus',
  job: 'zion resident'
};

export const PATCH_USER_PAYLOAD = {
  job: 'zion resident'
};

export const REGISTER_VALID = {
  email: 'eve.holt@reqres.in',
  password: 'pistol'
};

export const REGISTER_MISSING_PASSWORD = {
  email: 'eve.holt@reqres.in'
};

export const REGISTER_UNKNOWN_EMAIL = {
  email: 'unknown.user@example.com',
  password: 'anypass123'
};

export const LOGIN_VALID = {
  email: 'eve.holt@reqres.in',
  password: 'cityslicka'
};

export const LOGIN_MISSING_PASSWORD = {
  email: 'peter@klaven'
};

export function createUserPayload(overrides = {}) {
  return {
    name: overrides.name ?? `qa-user-${crypto.randomUUID()}`,
    job: overrides.job ?? 'qa automation engineer'
  };
}

export function updateUserPayload(overrides = {}) {
  return {
    name: overrides.name ?? `qa-user-${crypto.randomUUID()}`,
    job: overrides.job ?? 'qa automation lead'
  };
}
