# TC-REQRES_API — Reqres.in Public Test API

**Spec:** `documents/input/SPEC-REQRES_API.md` (Draft v0.1)
**Surface:** API (REST/JSON over HTTPS)
**Base URL:** `https://reqres.in` (loaded from `.env`)
**Auth:** `x-api-key: reqres-free-v1` (loaded from `.env`)

---

## Overview

This suite covers all documented endpoints of the reqres.in public test API:

- **Users** — CRUD + list + delayed response (`/api/users`)
- **Resources** — read-only list + single + not-found (`/api/unknown`)
- **Auth** — register and login with positive and negative flows (`/api/register`, `/api/login`)

**Actors:** Anonymous API consumer (single role — the API has no role-based access control beyond the `x-api-key` header).

---

## Requirement → TC-ID Traceability

| Req ID | Description | TC-IDs |
|--------|-------------|--------|
| FR-01 | GET /api/users?page={n} returns paginated list | TC-REQRES-001, TC-REQRES-002, TC-REQRES-003, TC-REQRES-004 |
| FR-02 | GET /api/users/{id} returns user by id | TC-REQRES-005, TC-REQRES-006, TC-REQRES-007 |
| FR-03 | GET /api/users/{id} for unknown id returns 404 | TC-REQRES-008 |
| FR-04 | POST /api/users creates user | TC-REQRES-009, TC-REQRES-010 |
| FR-05 | PUT /api/users/{id} replaces user | TC-REQRES-011, TC-REQRES-012 |
| FR-06 | PATCH /api/users/{id} partial update | TC-REQRES-013, TC-REQRES-014 |
| FR-07 | DELETE /api/users/{id} returns 204 | TC-REQRES-015 |
| FR-08 | GET /api/users?delay={s} honours delay | TC-REQRES-016 |
| FR-09 | GET /api/unknown returns paginated resources | TC-REQRES-017 |
| FR-10 | GET /api/unknown/{id} returns resource or 404 | TC-REQRES-018, TC-REQRES-019 |
| FR-11 | POST /api/register success | TC-REQRES-020 |
| FR-12 | POST /api/register missing password | TC-REQRES-021 |
| FR-13 | POST /api/register unknown email | TC-REQRES-022 |
| FR-14 | POST /api/login success | TC-REQRES-023 |
| FR-15 | POST /api/login missing password | TC-REQRES-024 |
| FR-16 | Content-Type: application/json on all responses | TC-REQRES-025 |

---

## Coverage Matrix

| Module | Positive | Negative | Boundary | Integration |
|--------|----------|----------|----------|-------------|
| Users — List | TC-REQRES-001 | — | TC-REQRES-002, 003, 004 | — |
| Users — Get | TC-REQRES-005 | TC-REQRES-008 | TC-REQRES-006, 007 | — |
| Users — Create | TC-REQRES-009 | TC-REQRES-010 | TC-REQRES-010 | — |
| Users — Update (PUT) | TC-REQRES-011 | TC-REQRES-012 | TC-REQRES-012 | — |
| Users — Update (PATCH) | TC-REQRES-013 | TC-REQRES-014 | TC-REQRES-014 | — |
| Users — Delete | TC-REQRES-015 | — | — | — |
| Users — Delay | TC-REQRES-016 | — | — | — |
| Resources — List | TC-REQRES-017 | — | — | — |
| Resources — Get | TC-REQRES-018 | TC-REQRES-019 | — | — |
| Auth — Register | TC-REQRES-020 | TC-REQRES-021, 022 | — | — |
| Auth — Login | TC-REQRES-023 | TC-REQRES-024 | — | — |
| Cross-cutting — Headers | TC-REQRES-025 | — | — | — |

---

## Users — List

### TC-REQRES-001 — GET /api/users?page=2 returns paginated user list

| Field | Value |
|-------|-------|
| **Spec reference** | FR-01, §2.1 U-LIST, §3.2 |
| **Module / Layer** | API |
| **Type** | Positive |
| **Priority** | P0 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Query: `page=2` |
| **Steps** | 1. Send `GET /api/users?page=2` with header `x-api-key: <from .env>`. |
| **Expected results** | 1. HTTP 200. Body contains `page` (int, == 2), `per_page` (int, == 6), `total` (int), `total_pages` (int), `data` (array of user objects with keys `id`, `email`, `first_name`, `last_name`, `avatar`), `support` (object with `url`). Response time < 3 s. Content-Type: `application/json`. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

**Request**

| Attr | Value |
|------|-------|
| Method | GET |
| Path | `/api/users?page=2` |
| Headers | `x-api-key: <from .env>`, `Accept: application/json` |

---

### TC-REQRES-002 — GET /api/users?page=1 returns first page

| Field | Value |
|-------|-------|
| **Spec reference** | FR-01, §5 boundary `page` |
| **Module / Layer** | API |
| **Type** | Boundary |
| **Priority** | P1 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Query: `page=1` |
| **Steps** | 1. Send `GET /api/users?page=1`. |
| **Expected results** | 1. HTTP 200. `page` == 1. `data` array is non-empty (up to `per_page` items). Each item has `id`, `email`, `first_name`, `last_name`, `avatar`. Response time < 3 s. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

### TC-REQRES-003 — GET /api/users?page=3 returns empty data beyond last page

| Field | Value |
|-------|-------|
| **Spec reference** | FR-01, §5 boundary `page` |
| **Module / Layer** | API |
| **Type** | Boundary |
| **Priority** | P1 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Query: `page=3` (documented `total_pages` is 2) |
| **Steps** | 1. Send `GET /api/users?page=3`. |
| **Expected results** | 1. HTTP 200. `page` == 3. `data` is an empty array `[]`. Pagination metadata (`per_page`, `total`, `total_pages`) still present. Response time < 3 s. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

### TC-REQRES-004 — GET /api/users?page=0 boundary page value

| Field | Value |
|-------|-------|
| **Spec reference** | FR-01, §5 boundary `page` |
| **Module / Layer** | API |
| **Type** | Boundary |
| **Priority** | P2 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Query: `page=0` |
| **Steps** | 1. Send `GET /api/users?page=0`. |
| **Expected results** | 1. HTTP 200. Body returns a valid JSON response with pagination keys present. Response time < 3 s. (**Note:** exact behavior for `page=0` is undocumented — `contract TBD`.) |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

## Users — Single Get

### TC-REQRES-005 — GET /api/users/2 returns user with canonical schema

| Field | Value |
|-------|-------|
| **Spec reference** | FR-02, §3.1 |
| **Module / Layer** | API |
| **Type** | Positive |
| **Priority** | P0 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Path: `id=2` |
| **Steps** | 1. Send `GET /api/users/2`. |
| **Expected results** | 1. HTTP 200. Body contains `data` object with `id` == 2, `email` == `"janet.weaver@reqres.in"`, `first_name` == `"Janet"`, `last_name` == `"Weaver"`, `avatar` (non-empty URL string). `support` object with `url` key. Response time < 3 s. Content-Type: `application/json`. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

**Request**

| Attr | Value |
|------|-------|
| Method | GET |
| Path | `/api/users/2` |
| Headers | `x-api-key: <from .env>`, `Accept: application/json` |

---

### TC-REQRES-006 — GET /api/users/1 boundary minimum valid id

| Field | Value |
|-------|-------|
| **Spec reference** | FR-02, §5 boundary `id` |
| **Module / Layer** | API |
| **Type** | Boundary |
| **Priority** | P1 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Path: `id=1` |
| **Steps** | 1. Send `GET /api/users/1`. |
| **Expected results** | 1. HTTP 200. `data.id` == 1. All required keys present (`email`, `first_name`, `last_name`, `avatar`). Response time < 3 s. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

### TC-REQRES-007 — GET /api/users/12 boundary maximum valid id

| Field | Value |
|-------|-------|
| **Spec reference** | FR-02, §5 boundary `id` |
| **Module / Layer** | API |
| **Type** | Boundary |
| **Priority** | P1 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Path: `id=12` |
| **Steps** | 1. Send `GET /api/users/12`. |
| **Expected results** | 1. HTTP 200. `data.id` == 12. All required keys present. Response time < 3 s. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

### TC-REQRES-008 — GET /api/users/23 returns 404 for unknown user

| Field | Value |
|-------|-------|
| **Spec reference** | FR-03, §2.1 U-GET-MISSING |
| **Module / Layer** | API |
| **Type** | Negative |
| **Priority** | P0 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Path: `id=23` (documented missing) |
| **Steps** | 1. Send `GET /api/users/23`. |
| **Expected results** | 1. HTTP 404. Body is `{}` (empty JSON object). Response time < 3 s. Content-Type: `application/json`. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

## Users — Create

### TC-REQRES-009 — POST /api/users creates user and echoes payload

| Field | Value |
|-------|-------|
| **Spec reference** | FR-04, §3.3 |
| **Module / Layer** | API |
| **Type** | Positive |
| **Priority** | P0 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Body: `{"name": "morpheus", "job": "leader"}` |
| **Steps** | 1. Send `POST /api/users` with body `{"name": "morpheus", "job": "leader"}`. |
| **Expected results** | 1. HTTP 201. Body echoes `name` == `"morpheus"`, `job` == `"leader"`. Body contains server-generated `id` (non-empty string) and `createdAt` (ISO-8601 timestamp string). Response time < 3 s. Content-Type: `application/json`. |
| **Postconditions / cleanup** | None (reqres.in does not persist created records) |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

**Request**

| Attr | Value |
|------|-------|
| Method | POST |
| Path | `/api/users` |
| Headers | `Content-Type: application/json`, `x-api-key: <from .env>` |
| Body | `{"name": "morpheus", "job": "leader"}` |

---

### TC-REQRES-010 — POST /api/users with empty name and job (boundary)

| Field | Value |
|-------|-------|
| **Spec reference** | FR-04, §5 boundary `name`/`job`, C-01 |
| **Module / Layer** | API |
| **Type** | Boundary |
| **Priority** | P1 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Sub-cases: <br>10a: `{"name": "", "job": ""}` <br>10b: `{}` (empty body) <br>10c: `{"name": "<1001 chars>", "job": "x"}` |
| **Steps** | 1. For each sub-case, send `POST /api/users` with the respective body. |
| **Expected results** | 1. Per current observed behavior, reqres.in echoes whatever is sent and returns HTTP 201 with `id` and `createdAt`. **Note:** Server-side validation of `name`/`job` is undocumented — see C-01. Assert 201 + presence of `id` + `createdAt`. Response time < 3 s. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

## Users — Update (PUT)

### TC-REQRES-011 — PUT /api/users/2 replaces user

| Field | Value |
|-------|-------|
| **Spec reference** | FR-05, §3.4 |
| **Module / Layer** | API |
| **Type** | Positive |
| **Priority** | P0 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Body: `{"name": "morpheus", "job": "zion resident"}` |
| **Steps** | 1. Send `PUT /api/users/2` with body `{"name": "morpheus", "job": "zion resident"}`. |
| **Expected results** | 1. HTTP 200. Body echoes `name` == `"morpheus"`, `job` == `"zion resident"`. Body contains `updatedAt` (ISO-8601 timestamp). Response time < 3 s. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

**Request**

| Attr | Value |
|------|-------|
| Method | PUT |
| Path | `/api/users/2` |
| Headers | `Content-Type: application/json`, `x-api-key: <from .env>` |
| Body | `{"name": "morpheus", "job": "zion resident"}` |

---

### TC-REQRES-012 — PUT /api/users/2 with empty body (boundary)

| Field | Value |
|-------|-------|
| **Spec reference** | FR-05, §5 boundary `name`/`job`, C-01 |
| **Module / Layer** | API |
| **Type** | Boundary |
| **Priority** | P2 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Body: `{}` |
| **Steps** | 1. Send `PUT /api/users/2` with empty body `{}`. |
| **Expected results** | 1. HTTP 200. Body contains `updatedAt`. **Note:** server-side validation is undocumented (C-01). Response time < 3 s. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

## Users — Update (PATCH)

### TC-REQRES-013 — PATCH /api/users/2 partial update

| Field | Value |
|-------|-------|
| **Spec reference** | FR-06, §3.4 |
| **Module / Layer** | API |
| **Type** | Positive |
| **Priority** | P0 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Body: `{"job": "zion resident"}` |
| **Steps** | 1. Send `PATCH /api/users/2` with body `{"job": "zion resident"}`. |
| **Expected results** | 1. HTTP 200. Body echoes `job` == `"zion resident"`. Body contains `updatedAt` (ISO-8601 timestamp). Response time < 3 s. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

**Request**

| Attr | Value |
|------|-------|
| Method | PATCH |
| Path | `/api/users/2` |
| Headers | `Content-Type: application/json`, `x-api-key: <from .env>` |
| Body | `{"job": "zion resident"}` |

---

### TC-REQRES-014 — PATCH /api/users/2 with empty body (boundary)

| Field | Value |
|-------|-------|
| **Spec reference** | FR-06, §5 boundary `name`/`job`, C-01 |
| **Module / Layer** | API |
| **Type** | Boundary |
| **Priority** | P2 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Body: `{}` |
| **Steps** | 1. Send `PATCH /api/users/2` with empty body `{}`. |
| **Expected results** | 1. HTTP 200. Body contains `updatedAt`. **Note:** validation is undocumented (C-01). Response time < 3 s. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

## Users — Delete

### TC-REQRES-015 — DELETE /api/users/2 returns 204

| Field | Value |
|-------|-------|
| **Spec reference** | FR-07, §2.1 U-DELETE |
| **Module / Layer** | API |
| **Type** | Positive |
| **Priority** | P0 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Path: `id=2` |
| **Steps** | 1. Send `DELETE /api/users/2`. |
| **Expected results** | 1. HTTP 204. Body is empty. Response time < 3 s. |
| **Postconditions / cleanup** | None (reqres.in does not persist deletions) |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

## Users — Delay

### TC-REQRES-016 — GET /api/users?delay=3 honours delay parameter

| Field | Value |
|-------|-------|
| **Spec reference** | FR-08, §2.1 U-DELAY |
| **Module / Layer** | API |
| **Type** | Positive |
| **Priority** | P1 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Query: `delay=3` |
| **Steps** | 1. Record current time. <br>2. Send `GET /api/users?delay=3`. <br>3. Record time after response. |
| **Expected results** | 1–3. HTTP 200. Elapsed time >= 3 seconds. Body matches the standard user list schema (same as FR-01). Response time < 15 s (extended SLA for delayed endpoint). |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

## Resources (unknown)

### TC-REQRES-017 — GET /api/unknown returns paginated resource list

| Field | Value |
|-------|-------|
| **Spec reference** | FR-09, §2.2 R-LIST |
| **Module / Layer** | API |
| **Type** | Positive |
| **Priority** | P0 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | None |
| **Steps** | 1. Send `GET /api/unknown`. |
| **Expected results** | 1. HTTP 200. Body contains `page`, `per_page`, `total`, `total_pages`, `data` (array). Each item in `data` has `id` (int), `name` (string), `year` (int), `color` (string matching `#[0-9A-Fa-f]{6}`), `pantone_value` (string). `support` object present. Response time < 3 s. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

### TC-REQRES-018 — GET /api/unknown/2 returns single resource

| Field | Value |
|-------|-------|
| **Spec reference** | FR-10, §2.2 R-GET |
| **Module / Layer** | API |
| **Type** | Positive |
| **Priority** | P0 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Path: `id=2` |
| **Steps** | 1. Send `GET /api/unknown/2`. |
| **Expected results** | 1. HTTP 200. `data` object has `id` == 2, `name`, `year`, `color`, `pantone_value`. `support` object present. Response time < 3 s. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

### TC-REQRES-019 — GET /api/unknown/23 returns 404 for unknown resource

| Field | Value |
|-------|-------|
| **Spec reference** | FR-10, §2.2 R-GET-MISSING |
| **Module / Layer** | API |
| **Type** | Negative |
| **Priority** | P0 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Path: `id=23` |
| **Steps** | 1. Send `GET /api/unknown/23`. |
| **Expected results** | 1. HTTP 404. Body is `{}` (empty JSON object). Response time < 3 s. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

## Auth — Register

### TC-REQRES-020 — POST /api/register with valid credentials succeeds

| Field | Value |
|-------|-------|
| **Spec reference** | FR-11, §2.3 A-REG-OK, §3.5 |
| **Module / Layer** | API |
| **Type** | Positive |
| **Priority** | P0 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Body: `{"email": "eve.holt@reqres.in", "password": "pistol"}` |
| **Steps** | 1. Send `POST /api/register` with body `{"email": "eve.holt@reqres.in", "password": "pistol"}`. |
| **Expected results** | 1. HTTP 200. Body contains `id` (int, == 4) and `token` (non-empty string, e.g. `"QpwL5tke4Pnpja7X4"`). Response time < 3 s. Content-Type: `application/json`. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

**Request**

| Attr | Value |
|------|-------|
| Method | POST |
| Path | `/api/register` |
| Headers | `Content-Type: application/json`, `x-api-key: <from .env>` |
| Body | `{"email": "eve.holt@reqres.in", "password": "pistol"}` |

---

### TC-REQRES-021 — POST /api/register missing password returns 400

| Field | Value |
|-------|-------|
| **Spec reference** | FR-12, §2.3 A-REG-FAIL, §3.6 |
| **Module / Layer** | API |
| **Type** | Negative |
| **Priority** | P0 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Body: `{"email": "eve.holt@reqres.in"}` |
| **Steps** | 1. Send `POST /api/register` with body `{"email": "eve.holt@reqres.in"}` (no `password` field). |
| **Expected results** | 1. HTTP 400. Body contains `error` == `"Missing password"`. No `id` or `token` field present. Response time < 3 s. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

### TC-REQRES-022 — POST /api/register with unknown email returns 400

| Field | Value |
|-------|-------|
| **Spec reference** | FR-13, §2.3 A-REG-FAIL2 |
| **Module / Layer** | API |
| **Type** | Negative |
| **Priority** | P0 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Body: `{"email": "unknown.user@example.com", "password": "anypass123"}` |
| **Steps** | 1. Send `POST /api/register` with body `{"email": "unknown.user@example.com", "password": "anypass123"}`. |
| **Expected results** | 1. HTTP 400. Body contains `error` == `"Note: Only defined users succeed registration"`. No `id` or `token` field present. Response time < 3 s. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

## Auth — Login

### TC-REQRES-023 — POST /api/login with valid credentials succeeds

| Field | Value |
|-------|-------|
| **Spec reference** | FR-14, §2.3 A-LOGIN-OK, §3.5 |
| **Module / Layer** | API |
| **Type** | Positive |
| **Priority** | P0 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Body: `{"email": "eve.holt@reqres.in", "password": "cityslicka"}` |
| **Steps** | 1. Send `POST /api/login` with body `{"email": "eve.holt@reqres.in", "password": "cityslicka"}`. |
| **Expected results** | 1. HTTP 200. Body contains `token` (non-empty string). Response time < 3 s. Content-Type: `application/json`. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

**Request**

| Attr | Value |
|------|-------|
| Method | POST |
| Path | `/api/login` |
| Headers | `Content-Type: application/json`, `x-api-key: <from .env>` |
| Body | `{"email": "eve.holt@reqres.in", "password": "cityslicka"}` |

---

### TC-REQRES-024 — POST /api/login missing password returns 400

| Field | Value |
|-------|-------|
| **Spec reference** | FR-15, §2.3 A-LOGIN-FAIL, §3.6 |
| **Module / Layer** | API |
| **Type** | Negative |
| **Priority** | P0 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Body: `{"email": "peter@klaven"}` |
| **Steps** | 1. Send `POST /api/login` with body `{"email": "peter@klaven"}` (no `password` field). |
| **Expected results** | 1. HTTP 400. Body contains `error` == `"Missing password"`. No `token` field present. Response time < 3 s. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API |

---

## Cross-cutting — Content-Type Header

### TC-REQRES-025 — All JSON endpoints return Content-Type: application/json

| Field | Value |
|-------|-------|
| **Spec reference** | FR-16 |
| **Module / Layer** | API |
| **Type** | Positive |
| **Priority** | P1 |
| **Actor / Role** | API consumer |
| **Preconditions** | Valid `x-api-key` configured in `.env` |
| **Test data** | Endpoints: `GET /api/users?page=1`, `GET /api/users/2`, `POST /api/users` (body: `{"name":"a","job":"b"}`), `GET /api/unknown`, `POST /api/register` (body: `{"email":"eve.holt@reqres.in","password":"pistol"}`), `POST /api/login` (body: `{"email":"eve.holt@reqres.in","password":"cityslicka"}`). |
| **Steps** | 1. For each endpoint above, send the request. <br>2. Check the `Content-Type` response header. |
| **Expected results** | 1–2. Every response's `Content-Type` header starts with `application/json`. Response time < 3 s per call. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API (validated as part of individual endpoint tests via assertion helper) |
| **Notes / dependencies** | This is a cross-cutting concern verified within each individual test's assertions. A dedicated parameterized sweep test may also be added. |

---

## Spec Gaps, Assumptions Avoided, and Clarification Questions

### Missing Information

| # | Gap | Impact |
|---|-----|--------|
| G-01 | Server-side validation for `name`/`job` fields on `POST /api/users`, `PUT`, `PATCH` is undocumented (C-01). | Cannot write strict negative validation test cases for these fields. Tests assert observed behavior (201/200 regardless of input). |
| G-02 | Canonical list of "defined" users for `/api/register` is undocumented (C-02). | Only `eve.holt@reqres.in` is asserted for successful registration. |
| G-03 | Rate limit / quota on `x-api-key: reqres-free-v1` is undocumented (C-03). | No rate-limit tests authored. CI runs may hit silent throttling. |
| G-04 | Stable 404 body shape for missing users — `{}` vs `null` vs error envelope (C-04). | Tests assert `{}` based on observed behavior; may need updating. |
| G-05 | Whether `delay` parameter is capped server-side (C-05). | No upper-bound delay test authored. |

### Ambiguities

| # | Ambiguity | Resolution |
|---|-----------|------------|
| A-01 | `GET /api/users?page=0` and negative page values — behavior undocumented. | Test authored (TC-REQRES-004) with a relaxed assertion; marked `contract TBD`. |
| A-02 | `DELETE /api/users/{id}` for non-existent id — still 204 or 404? | Spec says 204 for delete. Test authored for valid id only. |

### Assumptions Avoided

- Did **not** assume any role-based access control beyond the `x-api-key` header.
- Did **not** assume `POST /api/users` validates `name`/`job` as required fields.
- Did **not** assume rate limiting exists or its threshold.
- Did **not** invent error messages or status codes not documented in the spec.

### Clarification Questions

1. Are `name` and `job` required fields for `POST /api/users`? What error does the API return when they are missing or empty?
2. What is the complete allow-list of emails for successful `/api/register`?
3. What is the rate limit on `x-api-key: reqres-free-v1`? Is there a `429` + `Retry-After` response?
4. Does `DELETE /api/users/{id}` for a non-existent id return `204` or `404`?
5. Is `delay` capped at a maximum value? What happens with `delay=300`?
