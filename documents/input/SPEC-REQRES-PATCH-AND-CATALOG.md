# SPEC — reqres.in Partial Update & Resource Catalog

## Module — REQRES-PATCH-AND-CATALOG — Backend / API

| Field | Value |
|---|---|
| Spec Name | REQRES-PATCH-AND-CATALOG |
| Spec Version | 1.0 |
| Owner | VentureDive QA Boilerplate Team |
| Status | Draft |
| Author | (this file) |
| Reviewers | QA Lead |
| Created Date | 2026-05-21 |
| Last Updated | 2026-05-21 |
| Target Release | Backend test surface v2 — additive |
| Parent Spec | `documents/input/SPEC-REQRES_API.md` (full reqres.in contract — this file scopes a subset for new test authoring) |

## Revision History

**v1.0 — 2026-05-21.** Initial delta spec. Adds two endpoints to the backend automation coverage that the existing `automation/backend/tests/` suite does not yet exercise: `PATCH /api/users/{id}` (partial update) and `GET /api/unknown` (resource / colour catalog). The full reqres.in contract is documented in `SPEC-REQRES_API.md`; this file restricts QA scope to the two endpoints above so the layer-automation agent only generates code for the missing coverage.

## 1. Prerequisites

- The existing backend automation under `automation/backend/` continues to work. Test files for `TC-REQRES-001`, `005`, `008`, `009`, `011`, `015`, `020` already exist and **must not be modified by this intake**.
- reqres.in is reachable over HTTPS at `https://reqres.in`. The `REQRES_BASE_URL` and `REQRES_API_KEY` environment variables are populated in `automation/backend/.env`.
- The kit-shipped HTTP client `automation/backend/src/utils/reqres.js` (`freshClient`) and the shared assertion helpers in `automation/backend/src/utils/assertions.js` (`assertStatus`, `assertResponseTime`, `assertJsonContentType`, `assertSchema`, `asObject`, `asArray`) are the canonical building blocks; new tests use them, do not duplicate them.
- The hybrid integration layer under `automation/integration/` is unchanged and remains the publish path to TestRail + CQM after the new tests pass.
- The `tcIdPrefix` registered in `automation/integration/frameworks.json` for the backend framework is `TC-REQRES-`. New IDs allocated by this intake follow that prefix and are strictly above the current maximum (`020`).

## 2. Objective & Business Context

### 2.1 Business Objective

The current backend test suite exercises `GET`, `POST`, `PUT`, and `DELETE` against `/api/users`, plus `POST /api/register`. Two documented reqres.in endpoints have no coverage today:

1. **`PATCH /api/users/{id}`** — partial update of a user resource. The HTTP semantics differ from PUT: only fields present in the body are updated, and the response echoes only the submitted fields plus `updatedAt`. Validating PATCH separately from PUT proves the API client correctly serializes a subset payload and that the assertion helpers don't accidentally require a full user shape on the response.
2. **`GET /api/unknown`** — a paginated list of resources (colour records) that is structurally similar to `GET /api/users` but with a different schema (`id`, `name`, `year`, `color`, `pantone_value`). Covering this proves the suite generalises beyond `/api/users` — i.e. that we can author endpoint-agnostic helpers and schema validators.

Closing this coverage gap takes the suite from "users-only" to "users + a second resource family," which is the minimum bar for arguing the test architecture is reusable.

### 2.2 In Scope

- **`PATCH /api/users/{id}`** — partial update happy path (single field), partial update with multiple fields, partial update with an empty body. Response shape, status code, content type, response time, and side-effect-free behaviour (no row is actually created on the public reqres.in demo — we assert only the documented echo + timestamp).
- **`GET /api/unknown`** — paginated first page (default), explicit page parameter within bounds, page parameter past the last page (empty data array, no error). Response shape (page, per_page, total, total_pages, data array, support object), schema validation per item, content type, response time.

### 2.3 Out of Scope

- All currently-covered endpoints (`GET`, `POST`, `PUT`, `DELETE` on `/api/users`, `POST /api/register`). Their tests remain authoritative and **must not be changed** by this intake.
- `GET /api/unknown/{id}` (single-resource fetch) and `GET /api/unknown/23` (404 case). Documented in the parent spec but reserved for a future delta.
- `POST /api/login`, `POST /api/users?delay=N`, and any premium-tier reqres.in endpoint that requires `x-api-key` enforcement.
- Frontend or mobile concerns — this delta is **API-only**.
- Negative-validation cases on PATCH payload structure (e.g. non-JSON body, malformed JSON) — reqres.in does not document specific 4xx behaviour here, so we do not assert it.

### 2.4 Actors

| Actor | Description |
|---|---|
| API consumer | Any client integrating with reqres.in via `x-api-key`. Singular actor; identity does not affect any of the acceptance criteria below. |

## 3. User Stories

### Global Assumptions (apply to all stories below)

- All requests carry the `x-api-key` header from `REQRES_API_KEY` (env var). Tests use the shared `freshClient()` instance from `automation/backend/src/utils/reqres.js`.
- All response-time assertions use `assertResponseTime` with the kit-default 3-second budget.
- All JSON-body assertions use `assertJsonContentType` (Content-Type starts with `application/json`).
- All schema assertions use `assertSchema` against a JSON Schema file under `automation/backend/src/schemas/`. The file is created by the layer automation agent in the same change as the test.
- Tests run independently — no shared mutable state. reqres.in is a public demo that does not persist mutations, so each test is naturally idempotent.

---

### US-001 — Partially update a user with PATCH

**As an** API consumer
**I want to** send a partial body to `PATCH /api/users/{id}`
**So that** I can update a single attribute without sending the entire user object.

#### Journey reference

Backend Users API — supplementary to `US-USERS-PUT` already covered by `TC-REQRES-011`.

#### User Journey

The client wants to change the `job` field on user `2` without affecting `name`. They send `PATCH /api/users/2` with body `{"job":"zion resident"}` and the `x-api-key` header. The server processes the partial update and returns `200` with an echo of the submitted body plus a server-generated `updatedAt` timestamp.

#### Preconditions

- reqres.in is reachable.
- `REQRES_API_KEY` is populated in `automation/backend/.env`.
- User id `2` exists on reqres.in (fixed demo data — always present).

#### Acceptance Criteria

##### AC-001: Successful PATCH with a single field

**Given** the client builds a request `PATCH /api/users/2` with header `x-api-key: <env>` and JSON body `{"job":"zion resident"}`.
**When** the request is sent.
**Then** the response status is `200`.
**And** the response Content-Type starts with `application/json`.
**And** the response body contains `job` equal to `"zion resident"` exactly.
**And** the response body contains `updatedAt` matching the ISO-8601 instant pattern `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$`.
**And** the response body does **not** contain a `name` key (or, if reqres.in chooses to include it, the value is the empty string — the test must not require a specific echoed name).
**And** the request completes in **under 3 seconds** end-to-end.

##### AC-002: Successful PATCH with multiple fields

**Given** the client builds a request `PATCH /api/users/2` with body `{"name":"morpheus","job":"freed mind"}`.
**When** the request is sent.
**Then** the response status is `200`.
**And** the response body contains `name == "morpheus"` and `job == "freed mind"`.
**And** the response body contains `updatedAt` as ISO-8601.

##### AC-003: PATCH with an empty body

**Given** the client builds a request `PATCH /api/users/2` with body `{}`.
**When** the request is sent.
**Then** the response status is `200`.
**And** the response body contains `updatedAt` as ISO-8601.
**And** the response body contains no user-attribute keys other than `updatedAt`.

#### Validations

| Field | Rule | Behaviour |
|---|---|---|
| Path param `id` | Numeric (any positive integer) | reqres.in accepts any id and echoes the submitted body. The test uses id `2` for stability. |
| Body | Optional JSON object | Empty object returns only `updatedAt`. |
| `name` | Optional string | Echoed when present. |
| `job` | Optional string | Echoed when present. |

#### Edge Cases / Notes

- Reqres.in does not actually persist the PATCH — the response is a pure echo plus `updatedAt`. The test must not assume a follow-up `GET /api/users/2` reflects the patched values. (No follow-up GET is required.)
- The `updatedAt` value is server-generated; do not assert a specific literal — only that it parses as ISO-8601 and is recent (within the last 60 seconds, optional tolerance).

---

### US-002 — Browse the resource catalog

**As an** API consumer
**I want to** retrieve a paginated list of resources from `GET /api/unknown`
**So that** I can browse the catalog of colour records without coupling my client to the user-shaped schema.

#### Journey reference

Backend Resources API — net-new module for the backend test surface.

#### User Journey

The client wants to display a paginated grid of colour swatches. They send `GET /api/unknown` (and optionally `?page=N`) with the `x-api-key` header and receive a paginated response: a `data` array of colour records, plus pagination metadata (`page`, `per_page`, `total`, `total_pages`) and a `support` object.

#### Preconditions

- reqres.in is reachable.
- `REQRES_API_KEY` is populated.

#### Acceptance Criteria

##### AC-001: Successful GET — default first page

**Given** the client sends `GET /api/unknown` with header `x-api-key: <env>` (no query parameters).
**When** the request is processed.
**Then** the response status is `200`.
**And** the response Content-Type starts with `application/json`.
**And** the response body contains `page` (integer ≥ 1), `per_page` (integer, equal to `6` per reqres.in default), `total` (integer ≥ 6), and `total_pages` (integer ≥ 1).
**And** the response body contains `data` as a non-empty array with length ≤ `per_page`.
**And** every item in `data` has:
- `id` (positive integer),
- `name` (non-empty string),
- `year` (integer between 1900 and 2100 inclusive),
- `color` (string matching `^#[0-9a-fA-F]{6}$`),
- `pantone_value` (non-empty string).
**And** the response body contains `support.url` (non-empty URL string) and `support.text` (non-empty string).
**And** the request completes in under 3 seconds.

##### AC-002: Successful GET — explicit page parameter within bounds

**Given** the client sends `GET /api/unknown?page=2`.
**When** the request is processed.
**Then** the response status is `200`.
**And** the response body has `page == 2`.
**And** the rest of the response shape (`per_page`, `total`, `total_pages`, `support`, and the per-item schema for any items present in `data`) matches AC-001.

##### AC-003: GET past the last page returns empty data, not 404

**Given** the client sends `GET /api/unknown?page=999`.
**When** the request is processed.
**Then** the response status is `200` (not `404`).
**And** the response body has `page == 999`.
**And** `data` is an empty array.
**And** `total` and `total_pages` remain present and equal to the catalog's actual size (not zero).

#### Validations

| Field | Rule | Behaviour |
|---|---|---|
| Query param `page` | Optional integer ≥ 1 | Defaults to `1`. Values greater than `total_pages` return `200` with empty `data` (no error). |
| Query param `per_page` | Optional integer | Defaults to `6`. (Not asserted in this delta — kept as out-of-scope so we do not over-spec.) |

#### Edge Cases / Notes

- Reqres.in returns the same `total` / `total_pages` regardless of which page is requested. The test on AC-003 must not assume the catalog size — assert `>= 1`, not a specific number.
- `support.url` and `support.text` are reqres.in promotional fields. Their content is stable but not part of the resource contract; assert presence + non-empty, not specific strings.
- The hex `color` pattern is case-insensitive (`^#[0-9a-fA-F]{6}$`); reqres.in returns lower-case but the test must not require lower-case.

## 4. Non-Functional Requirements

| NFR | Rule |
|---|---|
| Response time | Each documented endpoint < 3 seconds end-to-end (matches existing TC-REQRES baseline). |
| Transport | HTTPS only. The test client must not fall back to HTTP. |
| Content-Type | All responses start with `application/json`. |
| Idempotency | All tests must run in any order, including in parallel with the existing 7. No shared state. |

## 5. Test data

- **For US-001**: user id `2` (always exists on reqres.in demo). Two payload variants are used (`{"job":"zion resident"}` for AC-001; `{"name":"morpheus","job":"freed mind"}` for AC-002; `{}` for AC-003).
- **For US-002**: no test data setup needed. reqres.in seeds the catalog at the host level.

## 6. Traceability — planned TC IDs

The QA author or `manual-testcase-authoring` agent allocates IDs from `TC-REQRES-021` upwards (current maximum in `automation/backend/testcases.md` is `TC-REQRES-020`). Suggested mapping:

| Acceptance Criterion | Planned TC ID | Status in repo today |
|---|---|---|
| US-001 / AC-001 | **TC-REQRES-021** | Already present in `automation/backend/testcases.md` (no test code yet) |
| US-001 / AC-002 | TC-REQRES-023 | New — author this case |
| US-001 / AC-003 | TC-REQRES-024 | New — author this case |
| US-002 / AC-001 | **TC-REQRES-022** | Already present in `automation/backend/testcases.md` (no test code yet) |
| US-002 / AC-002 | TC-REQRES-025 | New — author this case |
| US-002 / AC-003 | TC-REQRES-026 | New — author this case |

The agent flow is expected to:

1. Read this spec.
2. Notice that `TC-REQRES-021` and `TC-REQRES-022` are already authored in `automation/backend/testcases.md` (single-AC happy paths). Leave those blocks unchanged.
3. Author `TC-REQRES-023`, `024`, `025`, `026` as new blocks in the same `testcases.md` (matching the existing key-value format and the trailing `---` separator convention).
4. Generate Vitest test code under `automation/backend/tests/` for **all six** cases (021–026). Keep existing test files for `TC-REQRES-001 / 005 / 008 / 009 / 011 / 015 / 020` untouched.
5. Hand off to `/qa-testrail-cqm-sync` for final ID + format verification.
6. **Stop.** Do **not** invoke `npm test`, `npm run testrail:import`, or `npm run testrail:execute` — the human runs those after reviewing the diff.

## 7. Clarification Needed

None at this time. reqres.in is a stable public API and its documented behaviour for the two endpoints in this delta is unambiguous. If during authoring the agent encounters reqres.in behaviour that contradicts this spec (e.g. PATCH echoing `name` despite not being submitted), append a `## Clarification Needed` row to this file and **stop** rather than silently weakening an assertion.
