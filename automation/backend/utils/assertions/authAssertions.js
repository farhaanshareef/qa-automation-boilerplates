import { expect } from 'vitest';
import { asObject } from './coreAssertions.js';
import { recordAssertion } from '../evidence/testEvidence.js';
import { REGISTER_SUCCESS_ID } from '../../config/authConstants.js';

export function assertRegisterSuccess(responseBody) {
  const body = asObject(responseBody);
  recordAssertion({
    name: 'assertRegisterSuccess.id',
    expected: REGISTER_SUCCESS_ID,
    actual: body.id,
    message: 'register returns id'
  });
  expect(body.id).toBe(REGISTER_SUCCESS_ID);
  recordAssertion({
    name: 'assertRegisterSuccess.token',
    expected: 'string token',
    actual: typeof body.token,
    message: 'register returns token'
  });
  expect(body.token).toBeTypeOf('string');
}
