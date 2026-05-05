# TC-REQRES_API — Reqres.in Public Test API (active suite)

**Spec:** `documents/input/SPEC-REQRES_API.md` (Draft v0.1)
**Surface:** API (REST/JSON over HTTPS)
**Base URL:** loaded from `.env` (`REQRES_BASE_URL`)
**Auth:** `x-api-key` from `.env` (`REQRES_API_KEY`)

This document is the **manual testcase source** for the **seven** cases that remain in the Vitest suite under `automation/api-js/tests/`. Additional coverage (list boundaries, resources, delay, extra auth flows, and so on) was removed from automation to reduce TestRail / API usage; it is not deleted from the spec and can be reintroduced later if needed.

---

## Overview

**In automation:** Users (list, get, not-found, create, PUT, delete) and one positive register flow. **Not in this file / not automated here:** resource endpoints, delayed list, register/login negative paths, and list/get boundary cases beyond what the seven cases cover.

**Actors:** Anonymous API consumer (single role; access is gated by the `x-api-key` header per provider docs).

---

## Requirement → TC-ID Traceability

| Req ID | Description | TC-IDs (this suite) |
|--------|-------------|---------------------|
| FR-01 | GET /api/users?page={n} returns paginated list | TC-REQRES-001 |
| FR-02 | GET /api/users/{id} returns user by id | TC-REQRES-005 |
| FR-03 | GET /api/users/{id} for unknown id returns 404 | TC-REQRES-008 |
| FR-04 | POST /api/users creates user | TC-REQRES-009 |
| FR-05 | PUT /api/users/{id} replaces user | TC-REQRES-011 |
| FR-07 | DELETE /api/users/{id} returns 204 | TC-REQRES-015 |
| FR-11 | POST /api/register success | TC-REQRES-020 |

---

## Coverage Matrix (active cases only)

| Module | Positive | Negative | Boundary | Integration |
|--------|----------|----------|----------|-------------|
| Users — List | TC-REQRES-001 | — | Not in this reduced suite | — |
| Users — Get | TC-REQRES-005 | TC-REQRES-008 | Not in this reduced suite | — |
| Users — Create / PUT / Delete | TC-REQRES-009, 011, 015 | — | — | — |
| Auth — Register | TC-REQRES-020 | — | — | — |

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
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** API-JS (Vitest / TypeScript) |

**Request**

| Attr | Value |
|------|-------|
| Method | GET |
| Path | `/api/users?page=2` |
| Headers | `x-api-key: <from .env>`, `Accept: application/json` |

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
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** API-JS (Vitest / TypeScript) |

**Request**

| Attr | Value |
|------|-------|
| Method | GET |
| Path | `/api/users/2` |
| Headers | `x-api-key: <from .env>`, `Accept: application/json` |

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
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** API-JS (Vitest / TypeScript) |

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
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** API-JS (Vitest / TypeScript) |

**Request**

| Attr | Value |
|------|-------|
| Method | POST |
| Path | `/api/users` |
| Headers | `Content-Type: application/json`, `x-api-key: <from .env>` |
| Body | `{"name": "morpheus", "job": "leader"}` |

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
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** API-JS (Vitest / TypeScript) |

**Request**

| Attr | Value |
|------|-------|
| Method | PUT |
| Path | `/api/users/2` |
| Headers | `Content-Type: application/json`, `x-api-key: <from .env>` |
| Body | `{"name": "morpheus", "job": "zion resident"}` |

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
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** API-JS (Vitest / TypeScript) |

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
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** API-JS (Vitest / TypeScript) |

**Request**

| Attr | Value |
|------|-------|
| Method | POST |
| Path | `/api/register` |
| Headers | `Content-Type: application/json`, `x-api-key: <from .env>` |
| Body | `{"email": "eve.holt@reqres.in", "password": "pistol"}` |

---

## Spec Gaps, Assumptions Avoided, and Clarification Questions

### Missing Information

| # | Gap | Impact |
|---|-----|--------|
| G-01 | Server-side validation for `name`/`job` on write endpoints is undocumented (C-01). | This suite does not add boundary POST/PUT/PATCH cases removed from automation. |
| G-02–G-05 | As in the full spec (registration allow-list, rate limits, 404 body shape, delay caps). | Not exercised by the seven-case suite; see `documents/input/SPEC-REQRES_API.md`. |

### Ambiguities

Coverage intentionally narrowed for automation cost; re-expand TC files and `automation/api-js/testcases.md` before restoring broader TestRail imports.

### Clarification Questions

See the full spec and historical TC archive if the team restores TC-REQRES-002 … TC-REQRES-024.
