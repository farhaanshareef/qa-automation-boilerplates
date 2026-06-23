import { describe, expect, test, beforeAll } from 'vitest';
import {
  BEYOND_LAST_PAGE,
  CUSTOM_PER_PAGE,
  FIRST_PAGE,
  FULL_LIST_PER_PAGE,
  KNOWN_USER,
  KNOWN_USER_ID,
  LIST_PAGE,
  PER_PAGE,
  TOTAL_USERS,
  UNKNOWN_USER_ID
} from '@config/usersConstants.js';
import { requireCreatedUserId, resetCreatedUserId, setCreatedUserId } from '@config/usersRuntime.js';
import { usersListQuery, userPath, usersListPath } from '@helpers/usersHelpers.js';
import {
  usersListSchema,
  userGetSchema,
  userCreateSchema,
  userUpdateSchema
} from '../../../schemas/users/schema.js';
import {
  asObject,
  assertJsonContentType,
  assertRequestEchoedInResponse,
  assertResponseTime,
  assertSchema,
  assertStatus,
  expectIsoTimestamp
} from '../../../utils/assertions/coreAssertions.js';
import {
  assertPaginationMeta,
  assertUserBody
} from '../../../utils/assertions/usersAssertions.js';
import { CREATE_USER_PAYLOAD, UPDATE_USER_PAYLOAD } from '@payloads/user-management.js';
import { del, get, post, put } from '../../../utils/http/requestHandler.js';

describe('Reqres users API', () => {
  test('TC-REQRES-001 — GET /api/users?page=2 returns paginated user list', { tags: ['smoke'] }, async () => {
    const response = await get(usersListPath(), { query: usersListQuery(LIST_PAGE) });

    assertStatus(response, 200);
    assertResponseTime(response);
    assertJsonContentType(response);
    assertSchema(response, usersListSchema);
    const list = assertPaginationMeta(response.body, {
      page: LIST_PAGE,
      perPage: PER_PAGE,
      maxDataLength: PER_PAGE
    });
    expect(list.users.length).toBeLessThanOrEqual(list.perPage);
  });

  test('TC-REQRES-002 — GET /api/users?page=1&per_page=3 returns custom page size', { tags: ['regression'] }, async () => {
    const response = await get(usersListPath(), {
      query: usersListQuery({ page: FIRST_PAGE, perPage: CUSTOM_PER_PAGE })
    });

    assertStatus(response, 200);
    assertResponseTime(response);
    assertJsonContentType(response);
    assertSchema(response, usersListSchema);
    const list = assertPaginationMeta(response.body, {
      page: FIRST_PAGE,
      perPage: CUSTOM_PER_PAGE,
      total: TOTAL_USERS,
      maxDataLength: CUSTOM_PER_PAGE
    });
    expect(list.users).toHaveLength(CUSTOM_PER_PAGE);
  });

  test('TC-REQRES-003 — GET /api/users beyond last page returns empty data array', { tags: ['regression'] }, async () => {
    const response = await get(usersListPath(), {
      query: usersListQuery({ page: BEYOND_LAST_PAGE, perPage: PER_PAGE })
    });

    assertStatus(response, 200);
    assertResponseTime(response);
    assertJsonContentType(response);
    assertSchema(response, usersListSchema);
    const list = assertPaginationMeta(response.body, {
      page: BEYOND_LAST_PAGE,
      perPage: PER_PAGE,
      total: TOTAL_USERS
    });
    expect(list.users).toHaveLength(0);
  });

  test('TC-REQRES-004 — GET /api/users?page=1&per_page=12 returns full catalog on one page', { tags: ['regression'] }, async () => {
    const response = await get(usersListPath(), {
      query: usersListQuery({ page: FIRST_PAGE, perPage: FULL_LIST_PER_PAGE })
    });

    assertStatus(response, 200);
    assertResponseTime(response);
    assertJsonContentType(response);
    assertSchema(response, usersListSchema);
    const list = assertPaginationMeta(response.body, {
      page: FIRST_PAGE,
      perPage: FULL_LIST_PER_PAGE,
      total: TOTAL_USERS,
      totalPages: 1
    });
    expect(list.users).toHaveLength(TOTAL_USERS);
  });

  test('TC-REQRES-005 — GET /api/users/2 returns user with canonical schema', { tags: ['smoke'] }, async () => {
    const response = await get(userPath(KNOWN_USER_ID));

    assertStatus(response, 200);
    assertResponseTime(response);
    assertJsonContentType(response);
    assertSchema(response, userGetSchema);
    assertUserBody(response.body, KNOWN_USER_ID);
    const data = asObject(asObject(response.body).data);
    expect(data.email).toBe(KNOWN_USER.email);
    expect(data.first_name).toBe(KNOWN_USER.first_name);
    expect(data.last_name).toBe(KNOWN_USER.last_name);
  });

  test('TC-REQRES-008 — GET /api/users/23 returns 404 for unknown user', { tags: ['regression'] }, async () => {
    const response = await get(userPath(UNKNOWN_USER_ID));

    assertStatus(response, 404);
    assertResponseTime(response);
    assertJsonContentType(response);
    expect(response.body).toEqual({});
  });

  describe.sequential('Reqres users write chain — create then update/delete by saved id', () => {
    beforeAll(() => {
      resetCreatedUserId();
    });

    test('TC-REQRES-009 — POST /api/users creates user and echoes payload', { tags: ['regression'] }, async () => {
      const response = await post(usersListPath(), CREATE_USER_PAYLOAD);

      assertStatus(response, 201);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, userCreateSchema);
      assertRequestEchoedInResponse(CREATE_USER_PAYLOAD, response);
      const body = asObject(response.body);
      expect(body.id).toBeTypeOf('string');
      expectIsoTimestamp(body.createdAt);
      setCreatedUserId(body.id);
    });

    test('TC-REQRES-011 — PUT /api/users/{id} replaces created user', { tags: ['regression'] }, async () => {
      const userId = requireCreatedUserId();
      const response = await put(userPath(userId), UPDATE_USER_PAYLOAD);

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, userUpdateSchema);
      assertRequestEchoedInResponse(UPDATE_USER_PAYLOAD, response);
      expectIsoTimestamp(asObject(response.body).updatedAt);
    });

    test('TC-REQRES-015 — DELETE /api/users/{id} returns 204', { tags: ['regression'] }, async () => {
      const userId = requireCreatedUserId();
      const response = await del(userPath(userId));

      assertStatus(response, 204);
      assertResponseTime(response);
      expect(response.text).toBe('');
      expect(response.body).toBeUndefined();
    });
  });
});
