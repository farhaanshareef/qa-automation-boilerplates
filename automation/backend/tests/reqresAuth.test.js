import { describe, expect, test } from 'vitest';
import authSuccessSchema from '../src/schemas/reqres_auth_success.schema.json' with { type: 'json' };
import { hasReqresApiKey } from '../src/settings.js';
import {
  asObject,
  assertJsonContentType,
  assertResponseTime,
  assertSchema,
  assertStatus
} from '../src/utils/assertions.js';
import { REGISTER_VALID } from '../src/payloads/reqresPayloads.js';
import { freshClient } from '../src/utils/reqres.js';

describe('Reqres auth API — requires REQRES_API_KEY in automation/api-js/.env', () => {
  test.runIf(hasReqresApiKey())('TC-REQRES-020 — POST /api/register with valid credentials succeeds', async () => {
    const response = await freshClient().register(REGISTER_VALID);

    assertStatus(response, 200);
    assertResponseTime(response);
    assertJsonContentType(response);
    assertSchema(response, authSuccessSchema);
    const body = asObject(response.body);
    expect(body.id).toBe(4);
    expect(body.token).toBeTypeOf('string');
  });
});
