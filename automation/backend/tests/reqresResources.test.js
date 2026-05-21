import { describe, expect, test } from 'vitest';
import resourcesListSchema from '../src/schemas/reqres_resources_list.schema.json' with { type: 'json' };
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

const COLOR_HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;
const YEAR_MIN = 1900;
const YEAR_MAX = 2100;
const DEFAULT_PER_PAGE = 6;

function assertResourceItem(item, index) {
  const resource = asObject(item);
  expect(resource.id, `data[${index}].id should be a positive integer`).toBeTypeOf('number');
  expect(Number.isInteger(resource.id), `data[${index}].id should be an integer`).toBe(true);
  expect(resource.id).toBeGreaterThan(0);

  expect(resource.name, `data[${index}].name should be a non-empty string`).toBeTypeOf('string');
  expect(resource.name.length).toBeGreaterThan(0);

  expect(resource.year, `data[${index}].year should be an integer in [1900, 2100]`).toBeTypeOf('number');
  expect(Number.isInteger(resource.year)).toBe(true);
  expect(resource.year).toBeGreaterThanOrEqual(YEAR_MIN);
  expect(resource.year).toBeLessThanOrEqual(YEAR_MAX);

  expect(resource.color, `data[${index}].color should match ^#[0-9a-fA-F]{6}$`).toMatch(COLOR_HEX_PATTERN);

  expect(resource.pantone_value, `data[${index}].pantone_value should be non-empty`).toBeTypeOf('string');
  expect(resource.pantone_value.length).toBeGreaterThan(0);
}

function assertCatalogSupport(body) {
  const support = asObject(body.support);
  expect(support.url, 'support.url should be a non-empty string').toBeTypeOf('string');
  expect(support.url.length).toBeGreaterThan(0);
  expect(support.text, 'support.text should be a non-empty string').toBeTypeOf('string');
  expect(support.text.length).toBeGreaterThan(0);
}

describe('Reqres resources catalog API — requires REQRES_API_KEY in automation/backend/.env', () => {
  test.runIf(hasReqresApiKey())(
    'TC-REQRES-022 — GET /api/unknown returns paginated catalog with default page',
    async () => {
      const response = await freshClient().listResources();

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, resourcesListSchema);

      const body = asObject(response.body);
      expect(body.page).toBeTypeOf('number');
      expect(body.page).toBeGreaterThanOrEqual(1);
      expect(body.per_page).toBe(DEFAULT_PER_PAGE);
      expect(body.total).toBeGreaterThanOrEqual(DEFAULT_PER_PAGE);
      expect(body.total_pages).toBeGreaterThanOrEqual(1);

      const data = asArray(body.data);
      expect(data.length).toBeGreaterThan(0);
      expect(data.length).toBeLessThanOrEqual(body.per_page);
      data.forEach((item, index) => assertResourceItem(item, index));

      assertCatalogSupport(body);
    }
  );

  test.runIf(hasReqresApiKey())(
    'TC-REQRES-025 — GET /api/unknown?page=2 returns explicit page within bounds',
    async () => {
      const response = await freshClient().listResources({ page: 2 });

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, resourcesListSchema);

      const body = asObject(response.body);
      expect(body.page).toBe(2);
      expect(body.per_page).toBeTypeOf('number');
      expect(body.total).toBeTypeOf('number');
      expect(body.total_pages).toBeTypeOf('number');

      const data = asArray(body.data);
      // Spec AC-002: items, if present, match the AC-001 schema. Empty data is acceptable.
      data.forEach((item, index) => assertResourceItem(item, index));

      assertCatalogSupport(body);
    }
  );

  test.runIf(hasReqresApiKey())(
    'TC-REQRES-026 — GET /api/unknown?page=999 returns 200 with empty data',
    async () => {
      const response = await freshClient().listResources({ page: 999 });

      assertStatus(response, 200);
      assertResponseTime(response);
      assertJsonContentType(response);
      assertSchema(response, resourcesListSchema);

      const body = asObject(response.body);
      expect(body.page).toBe(999);

      const data = asArray(body.data);
      expect(data.length, 'data should be empty when page > total_pages').toBe(0);

      // Spec AC-003: catalog totals remain present and reflect actual size (>= 1), not zero.
      expect(body.total).toBeTypeOf('number');
      expect(body.total).toBeGreaterThanOrEqual(1);
      expect(body.total_pages).toBeTypeOf('number');
      expect(body.total_pages).toBeGreaterThanOrEqual(1);
    }
  );
});
