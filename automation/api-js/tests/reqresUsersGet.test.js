import { describe, expect, test } from 'vitest';
import userGetSchema from '../src/schemas/reqres_user_get.schema.json' with { type: 'json' };
import { hasReqresApiKey } from '../src/settings.js';
import {
  asObject,
  assertJsonContentType,
  assertResponseTime,
  assertSchema,
  assertStatus
} from '../src/utils/assertions.js';
import { freshClient } from '../src/utils/reqres.js';

function assertUserBody(responseBody, expectedId) {
  const body = asObject(responseBody);
  const data = asObject(body.data);
  expect(data.id).toBe(expectedId);
  expect(data.email).toBeTypeOf('string');
  expect(data.first_name).toBeTypeOf('string');
  expect(data.last_name).toBeTypeOf('string');
  expect(data.avatar).toBeTypeOf('string');
}

describe('Reqres users get API — requires REQRES_API_KEY in automation/api-js/.env', () => {
  test.runIf(hasReqresApiKey())('TC-REQRES-005 — GET /api/users/2 returns user with canonical schema', async () => {
    const response = await freshClient().getUser(2);

    assertStatus(response, 200);
    assertResponseTime(response);
    assertJsonContentType(response);
    assertSchema(response, userGetSchema);
    assertUserBody(response.body, 2);
    const data = asObject(asObject(response.body).data);
    expect(data.email).toBe('janet.weaver@reqres.in');
    expect(data.first_name).toBe('Janet');
    expect(data.last_name).toBe('Weaver');
  });

  test.runIf(hasReqresApiKey())('TC-REQRES-008 — GET /api/users/23 returns 404 for unknown user', async () => {
    const response = await freshClient().getUser(23);

    assertStatus(response, 404);
    assertResponseTime(response);
    assertJsonContentType(response);
    expect(response.body).toEqual({});
  });
});
