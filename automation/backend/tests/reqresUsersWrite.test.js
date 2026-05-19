import { describe, expect, test } from 'vitest';
import userCreateSchema from '../src/schemas/reqres_user_create.schema.json' with { type: 'json' };
import userUpdateSchema from '../src/schemas/reqres_user_update.schema.json' with { type: 'json' };
import { hasReqresApiKey } from '../src/settings.js';
import {
  asObject,
  assertJsonContentType,
  assertRequestEchoedInResponse,
  assertResponseTime,
  assertSchema,
  assertStatus,
  expectIsoTimestamp
} from '../src/utils/assertions.js';
import {
  CREATE_USER_PAYLOAD,
  UPDATE_USER_PAYLOAD
} from '../src/payloads/reqresPayloads.js';
import { freshClient } from '../src/utils/reqres.js';

describe('Reqres users write API — requires REQRES_API_KEY in automation/api-js/.env', () => {
  test.runIf(hasReqresApiKey())('TC-REQRES-009 — POST /api/users creates user and echoes payload', async () => {
    const response = await freshClient().createUser(CREATE_USER_PAYLOAD);

    assertStatus(response, 201);
    assertResponseTime(response);
    assertJsonContentType(response);
    assertSchema(response, userCreateSchema);
    assertRequestEchoedInResponse(CREATE_USER_PAYLOAD, response);
    const body = asObject(response.body);
    expect(body.id).toBeTypeOf('string');
    expectIsoTimestamp(body.createdAt);
  });

  test.runIf(hasReqresApiKey())('TC-REQRES-011 — PUT /api/users/2 replaces user', async () => {
    const response = await freshClient().updateUser(2, UPDATE_USER_PAYLOAD);

    assertStatus(response, 200);
    assertResponseTime(response);
    assertJsonContentType(response);
    assertSchema(response, userUpdateSchema);
    assertRequestEchoedInResponse(UPDATE_USER_PAYLOAD, response);
    expectIsoTimestamp(asObject(response.body).updatedAt);
  });

  test.runIf(hasReqresApiKey())('TC-REQRES-015 — DELETE /api/users/2 returns 204', async () => {
    const response = await freshClient().deleteUser(2);

    assertStatus(response, 204);
    assertResponseTime(response);
    expect(response.text).toBe('');
    expect(response.body).toBeUndefined();
  });
});
