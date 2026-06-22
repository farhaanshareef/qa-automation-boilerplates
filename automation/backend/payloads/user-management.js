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
