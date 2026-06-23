import { describe, expect, test } from 'vitest';
import {
  MINGLEAT_FIRST_PAGE,
  MINGLEAT_INVALID_PAGE_SIZE,
  MINGLEAT_KNOWN_ROLE_ID,
  MINGLEAT_PAGE_SIZE_DEFAULT,
  MINGLEAT_PAGE_SIZE_LARGE,
  MINGLEAT_PAGE_SIZE_MEDIUM,
  MINGLEAT_SEARCH_HIT,
  MINGLEAT_SEARCH_MISS,
  MINGLEAT_SECOND_PAGE,
  MINGLEAT_SORT_ASC,
  MINGLEAT_SORT_BY_NAME,
  MINGLEAT_SORT_DESC,
  MINGLEAT_STATUS_ACTIVE,
  MINGLEAT_STATUS_SUSPENDED,
  MINGLEAT_UNKNOWN_ROLE_IDS
} from '@config/mingleatUsersConstants.js';
import { mingleatSuiteEnabled } from '@config/settings.js';
import { mingleatUsersListPath, mingleatUsersListQuery } from '@helpers/mingleatUsersHelpers.js';
import { mingleatUsersListSchema } from '../../../schemas/mingleat/schema.js';
import {
  assertJsonContentType,
  assertResponseTime,
  assertSchema,
  assertStatus
} from '../../../utils/assertions/coreAssertions.js';
import {
  assertMingleatEmptySearch,
  assertMingleatItemsHaveStatus,
  assertMingleatPagination,
  assertMingleatSearchResults,
  assertMingleatServerSortedByName,
  assertMingleatValidationError
} from '../../../utils/assertions/mingleatUsersAssertions.js';
import { mingleatGet } from '../../../utils/http/mingleatRequestHandler.js';

const describeMingleat = mingleatSuiteEnabled() ? describe : describe.skip;

describeMingleat('Mingleat users API — GET /api/v1/users', () => {
  describe('Pagination', () => {
    test('TC-MING-001 — page=1&pageSize=25 returns paginated list envelope', { tags: ['smoke'] }, async () => {
      const response = await mingleatGet(mingleatUsersListPath(), {
        query: mingleatUsersListQuery()
      });

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, mingleatUsersListSchema);
      const list = assertMingleatPagination(response.body, {
        page: MINGLEAT_FIRST_PAGE,
        pageSize: MINGLEAT_PAGE_SIZE_DEFAULT,
        minItemCount: 1,
        maxItemCount: MINGLEAT_PAGE_SIZE_DEFAULT
      });
      expect(list.totalRecords).toBeGreaterThan(0);
      expect(list.totalPages).toBeGreaterThanOrEqual(1);
    });

    test('TC-MING-002 — page=2&pageSize=25 returns second page slice', { tags: ['regression'] }, async () => {
      const response = await mingleatGet(mingleatUsersListPath(), {
        query: mingleatUsersListQuery({
          page: MINGLEAT_SECOND_PAGE,
          pageSize: MINGLEAT_PAGE_SIZE_DEFAULT
        })
      });

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, mingleatUsersListSchema);
      assertMingleatPagination(response.body, {
        page: MINGLEAT_SECOND_PAGE,
        pageSize: MINGLEAT_PAGE_SIZE_DEFAULT,
        minItemCount: 1,
        maxItemCount: MINGLEAT_PAGE_SIZE_DEFAULT
      });
    });
  });

  describe('Page size', () => {
    test('TC-MING-003 — pageSize=50 is honoured server-side', { tags: ['regression'] }, async () => {
      const response = await mingleatGet(mingleatUsersListPath(), {
        query: mingleatUsersListQuery({ pageSize: MINGLEAT_PAGE_SIZE_MEDIUM })
      });

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, mingleatUsersListSchema);
      assertMingleatPagination(response.body, {
        pageSize: MINGLEAT_PAGE_SIZE_MEDIUM,
        maxItemCount: MINGLEAT_PAGE_SIZE_MEDIUM
      });
    });

    test('TC-MING-004 — pageSize=100 is honoured server-side', { tags: ['regression'] }, async () => {
      const response = await mingleatGet(mingleatUsersListPath(), {
        query: mingleatUsersListQuery({ pageSize: MINGLEAT_PAGE_SIZE_LARGE })
      });

      assertStatus(response, 200);
      assertResponseTime(response, 10_000);
      assertJsonContentType(response);
      assertSchema(response, mingleatUsersListSchema);
      assertMingleatPagination(response.body, {
        pageSize: MINGLEAT_PAGE_SIZE_LARGE,
        maxItemCount: MINGLEAT_PAGE_SIZE_LARGE
      });
    });
  });

  describe('Server-side sorting', () => {
    test('TC-MING-005 — sortBy=name&sortOrder=asc sorts by fullName ascending', { tags: ['regression'] }, async () => {
      const response = await mingleatGet(mingleatUsersListPath(), {
        query: mingleatUsersListQuery({
          sortBy: MINGLEAT_SORT_BY_NAME,
          sortOrder: MINGLEAT_SORT_ASC
        })
      });

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, mingleatUsersListSchema);
      assertMingleatServerSortedByName(response.body, MINGLEAT_SORT_ASC);
    });

    test('TC-MING-006 — sortBy=name&sortOrder=desc sorts by fullName descending', { tags: ['regression'] }, async () => {
      const response = await mingleatGet(mingleatUsersListPath(), {
        query: mingleatUsersListQuery({
          sortBy: MINGLEAT_SORT_BY_NAME,
          sortOrder: MINGLEAT_SORT_DESC
        })
      });

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, mingleatUsersListSchema);
      assertMingleatServerSortedByName(response.body, MINGLEAT_SORT_DESC);
    });
  });

  describe('Server-side search', () => {
    test('TC-MING-007 — q=Farhan returns matching users only', { tags: ['regression'] }, async () => {
      const response = await mingleatGet(mingleatUsersListPath(), {
        query: mingleatUsersListQuery({ q: MINGLEAT_SEARCH_HIT })
      });

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, mingleatUsersListSchema);
      const list = assertMingleatSearchResults(response.body, MINGLEAT_SEARCH_HIT);
      expect(list.totalRecords).toBeGreaterThanOrEqual(1);
    });

    test('TC-MING-008 — q=sarah returns empty items with zero totals', { tags: ['regression'] }, async () => {
      const response = await mingleatGet(mingleatUsersListPath(), {
        query: mingleatUsersListQuery({ q: MINGLEAT_SEARCH_MISS })
      });

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, mingleatUsersListSchema);
      assertMingleatEmptySearch(response.body);
    });
  });

  describe('Server-side filters', () => {
    test('TC-MING-009 — statuses=ACTIVE returns only ACTIVE users', { tags: ['regression'] }, async () => {
      const response = await mingleatGet(mingleatUsersListPath(), {
        query: mingleatUsersListQuery({ statuses: MINGLEAT_STATUS_ACTIVE })
      });

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, mingleatUsersListSchema);
      assertMingleatItemsHaveStatus(response.body, MINGLEAT_STATUS_ACTIVE);
    });

    test('TC-MING-010 — statuses=ACTIVE,SUSPENDED accepts combined status filter', { tags: ['regression'] }, async () => {
      const response = await mingleatGet(mingleatUsersListPath(), {
        query: mingleatUsersListQuery({
          statuses: [MINGLEAT_STATUS_ACTIVE, MINGLEAT_STATUS_SUSPENDED]
        })
      });

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, mingleatUsersListSchema);
      const list = assertMingleatPagination(response.body, { minItemCount: 1 });
      for (const item of list.items) {
        expect([MINGLEAT_STATUS_ACTIVE, MINGLEAT_STATUS_SUSPENDED]).toContain(item.status);
      }
    });

    test('TC-MING-011 — roleIds with unknown UUIDs returns empty result set', { tags: ['regression'] }, async () => {
      const response = await mingleatGet(mingleatUsersListPath(), {
        query: mingleatUsersListQuery({ roleIds: MINGLEAT_UNKNOWN_ROLE_IDS })
      });

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, mingleatUsersListSchema);
      assertMingleatEmptySearch(response.body);
    });

    test('TC-MING-012 — roleIds with known role id returns matching users', { tags: ['regression'] }, async () => {
      const response = await mingleatGet(mingleatUsersListPath(), {
        query: mingleatUsersListQuery({ roleIds: MINGLEAT_KNOWN_ROLE_ID })
      });

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, mingleatUsersListSchema);
      const list = assertMingleatPagination(response.body, { minItemCount: 1 });
      for (const item of list.items) {
        expect(item.role?.id, `user ${item.id} role id`).toBe(MINGLEAT_KNOWN_ROLE_ID);
      }
    });
  });

  describe('Combined query', () => {
    test('TC-MING-013 — combined q, roleIds, statuses, sort and pagination params', { tags: ['regression'] }, async () => {
      const response = await mingleatGet(mingleatUsersListPath(), {
        query: mingleatUsersListQuery({
          q: MINGLEAT_SEARCH_MISS,
          roleIds: MINGLEAT_UNKNOWN_ROLE_IDS,
          statuses: [MINGLEAT_STATUS_ACTIVE, MINGLEAT_STATUS_SUSPENDED],
          sortBy: MINGLEAT_SORT_BY_NAME,
          sortOrder: MINGLEAT_SORT_ASC,
          page: MINGLEAT_FIRST_PAGE,
          pageSize: MINGLEAT_PAGE_SIZE_DEFAULT
        })
      });

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, mingleatUsersListSchema);
      assertMingleatEmptySearch(response.body);
    });
  });

  describe('Validation', () => {
    test('TC-MING-014 — invalid pageSize returns 400 validation error', { tags: ['regression'] }, async () => {
      const response = await mingleatGet(mingleatUsersListPath(), {
        query: mingleatUsersListQuery({ pageSize: MINGLEAT_INVALID_PAGE_SIZE })
      });

      assertStatus(response, 400);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertMingleatValidationError(response.body);
    });
  });
});
