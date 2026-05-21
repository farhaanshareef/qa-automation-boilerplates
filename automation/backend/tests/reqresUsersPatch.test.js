import { describe, expect, test } from 'vitest';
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
  PATCH_USER_EMPTY_PAYLOAD,
  PATCH_USER_MULTI_FIELD_PAYLOAD,
  PATCH_USER_PAYLOAD,
  USER_ATTRIBUTE_KEYS
} from '../src/payloads/reqresPayloads.js';
import { freshClient } from '../src/utils/reqres.js';

const TARGET_USER_ID = 2;

describe('Reqres users PATCH API — requires REQRES_API_KEY in automation/backend/.env', () => {
  test.runIf(hasReqresApiKey())(
    'TC-REQRES-021 — PATCH /api/users/2 partially updates a single field',
    async () => {
      const response = await freshClient().patchUser(TARGET_USER_ID, PATCH_USER_PAYLOAD);

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, userUpdateSchema);
      assertRequestEchoedInResponse(PATCH_USER_PAYLOAD, response);

      const body = asObject(response.body);
      expect(body.job).toBe(PATCH_USER_PAYLOAD.job);
      expectIsoTimestamp(body.updatedAt);
      // Spec US-001 / AC-001 — name may be absent or empty; never required to match.
      if (Object.prototype.hasOwnProperty.call(body, 'name')) {
        expect(body.name, "echoed 'name' must not contradict the un-submitted field").toBe('');
      }
    }
  );

  test.runIf(hasReqresApiKey())(
    'TC-REQRES-023 — PATCH /api/users/2 updates multiple fields',
    async () => {
      const response = await freshClient().patchUser(TARGET_USER_ID, PATCH_USER_MULTI_FIELD_PAYLOAD);

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, userUpdateSchema);
      assertRequestEchoedInResponse(PATCH_USER_MULTI_FIELD_PAYLOAD, response);

      const body = asObject(response.body);
      expect(body.name).toBe(PATCH_USER_MULTI_FIELD_PAYLOAD.name);
      expect(body.job).toBe(PATCH_USER_MULTI_FIELD_PAYLOAD.job);
      expectIsoTimestamp(body.updatedAt);
    }
  );

  test.runIf(hasReqresApiKey())(
    'TC-REQRES-024 — PATCH /api/users/2 with empty body returns only updatedAt',
    async () => {
      const response = await freshClient().patchUser(TARGET_USER_ID, PATCH_USER_EMPTY_PAYLOAD);

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, userUpdateSchema);

      const body = asObject(response.body);
      expectIsoTimestamp(body.updatedAt);
      // Spec US-001 / AC-003 — no user attribute is required; if reqres.in
      // echoes a key, the spec only tolerates an empty string.
      for (const key of USER_ATTRIBUTE_KEYS) {
        if (Object.prototype.hasOwnProperty.call(body, key)) {
          expect(body[key], `echoed '${key}' must be empty for an empty PATCH`).toBe('');
        }
      }
    }
  );
});
