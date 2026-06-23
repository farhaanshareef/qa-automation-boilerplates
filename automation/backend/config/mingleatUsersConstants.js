/** Pinned query values for Mingleat GET /api/v1/users (observed dev catalog). */
export const MINGLEAT_FIRST_PAGE = 1;
export const MINGLEAT_SECOND_PAGE = 2;
export const MINGLEAT_PAGE_SIZE_DEFAULT = 25;
export const MINGLEAT_PAGE_SIZE_MEDIUM = 50;
export const MINGLEAT_PAGE_SIZE_LARGE = 100;

export const MINGLEAT_SORT_BY_NAME = 'name';
export const MINGLEAT_SORT_BY_ROLE = 'role';
export const MINGLEAT_SORT_BY_STATUS = 'status';
export const MINGLEAT_SORT_ASC = 'asc';
export const MINGLEAT_SORT_DESC = 'desc';

export const MINGLEAT_SEARCH_HIT = 'Farhan';
export const MINGLEAT_SEARCH_MISS = 'sarah';

export const MINGLEAT_STATUS_ACTIVE = 'ACTIVE';
export const MINGLEAT_STATUS_SUSPENDED = 'SUSPENDED';

/** Super Admin role id observed in dev (Farhan / QA Active rows). */
export const MINGLEAT_KNOWN_ROLE_ID = 'ea690886-bb51-414a-a49f-06b367887217';

/** Placeholder ids from API contract examples — expected to return zero rows. */
export const MINGLEAT_UNKNOWN_ROLE_IDS = [
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222'
];

export const MINGLEAT_INVALID_PAGE_SIZE = 3;
