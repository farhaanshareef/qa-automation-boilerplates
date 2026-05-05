import { describe, expect, test } from 'vitest';
import usersListSchema from '../src/schemas/reqres_users_list.schema.json' with { type: 'json' };
import { hasReqresApiKey } from '../src/settings.js';
import {
  asArray,
  asObject,
  assertJsonContentType,
  assertResponseTime,
  assertSchema,
  assertStatus
} from '../src/utils/assertions.js';
import { freshClient } from '../src/utils/reqres.js';

describe('Reqres users list API — requires REQRES_API_KEY in automation/api-js/.env', () => {
  test.runIf(hasReqresApiKey())('TC-REQRES-001 — GET /api/users?page=2 returns paginated user list', async () => {
    const response = await freshClient().listUsers({ page: 2 });

    assertStatus(response, 200);
    assertResponseTime(response);
    assertJsonContentType(response);
    assertSchema(response, usersListSchema);
    const body = asObject(response.body);
    expect(body.page).toBe(2);
    expect(body.per_page).toBe(6);
    expect(asArray(body.data).length).toBeLessThanOrEqual(body.per_page);
  });
});
