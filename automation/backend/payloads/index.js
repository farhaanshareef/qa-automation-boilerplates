import * as auth from './auth.js';
import * as userManagement from './user-management.js';

/** @payloads — merged facade for all module payload factories. */
export const Payloads = {
  auth,
  userManagement
};

export * from './auth.js';
export * from './user-management.js';
