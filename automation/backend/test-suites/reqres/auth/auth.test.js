import { describe, test } from 'vitest';
import { AUTH_REGISTER } from '../../../all-endpoints/auth.endpoints.js';
import { authSuccessSchema } from '../../../schemas/auth/schema.js';
import {
  assertJsonContentType,
  assertResponseTime,
  assertSchema,
  assertStatus
} from '../../../utils/assertions/coreAssertions.js';
import { assertRegisterSuccess } from '../../../utils/assertions/authAssertions.js';
import { REGISTER_VALID } from '@payloads/auth.js';
import { post } from '../../../utils/http/requestHandler.js';

describe('Reqres auth API', () => {
  test('TC-REQRES-020 — POST /api/register with valid credentials succeeds', { tags: ['smoke'] }, async () => {
    const response = await post(AUTH_REGISTER, REGISTER_VALID);

    assertStatus(response, 200);
    assertResponseTime(response);
    assertJsonContentType(response);
    assertSchema(response, authSuccessSchema);
    assertRegisterSuccess(response.body);
  });
});
