# Test plan — Reqres.in Public Test API

**Version:** 0.1  
**Author / role:** QA Automation Lead (agent-generated)  
**Date:** 2026-04-23  
**Spec reference:** `documents/input/SPEC-REQRES_API.md`  
**Context reference:** No `documents/input/PROJECT_CONTEXT.md` for this intake — see *Note on project context* below.  
**Folder:** `documents/output/Test Plan/` (kit convention)

---

## Note on project context

The repository's current project context is Mixed, but this intake is explicitly scoped to the **reqres.in** public API using the JavaScript backend automation agent. This plan limits work to the **API-JS** layer (`automation/api-js/`) and the manual rules `01-global` + `02-backend` + `05-output-review`. Frontend (`03`) and mobile (`04`) layers are intentionally excluded for this ReqRes pass.

---

## 1. Introduction & objectives

- **In scope:** Functional verification of the public reqres.in REST endpoints listed in `SPEC-REQRES_API.md` §2 (Users, Resources, Auth) — happy path, negative validation, boundary inputs, schema contract, and the documented `delay` behaviour.
- **Out of scope:** UI testing (no UI exists), performance benchmarking beyond observing the `delay=` parameter, security/penetration testing, load testing, mobile.
- **Quality objectives:**
  - Every documented endpoint in scope has at least one **positive** and one **negative or boundary** automated test.
  - Each automated test is tagged with its TC-ID and traceable to a FR-ID in the SPEC.
  - Run produces sequential per-TC results in the orchestrator report.

---

## 2. References

| Document | Path |
|----------|------|
| Specification | `documents/input/SPEC-REQRES_API.md` |
| Postman seed | `https://www.postman.com/lunar-meteor-471360/kishore-api-test/request/gbelkk0/https-reqres-in-api-users-2` |
| Public API docs | `https://reqres.in/` |
| Project test plan (baseline) | `documents/output/Test Plan/PROJECT_TEST_PLAN.md` (different product — kept for repo continuity) |
| Manual QA rules applied | `rules/manual-qa-rules/01-global-qa-rules.mdc`, `02-backend-qa-rules.mdc`, `05-output-review-rules.mdc` |
| Automation rules applied | `.cursor/rules/api-automation.rules.mdc`, `rules/automation.rules`, `rules/api-automation.rules`, skill `qa-api-automation` |
| Execution / reporting | `rules/execution.rules`, `rules/reporting.rules` |

---

## 3. Scope & coverage approach

| Functional area | FR-IDs | Test types |
|-----------------|--------|------------|
| List / read users | FR-01, FR-02, FR-03 | Positive, negative, boundary (page, id) |
| Create / update / delete user | FR-04, FR-05, FR-06, FR-07 | Positive, contract |
| Delayed list | FR-08 | Boundary (delay) |
| Resources | FR-09, FR-10 | Positive, negative |
| Register / Login | FR-11–FR-15 | Positive, negative validation |
| Cross-cutting (Content-Type, key) | FR-16, FR-17 | Contract / negative |

- **Techniques:** Boundary value analysis (page=0/1/last/last+1; id=0/1/12/13/23), equivalence partitioning (auth body: missing/empty/present), schema/contract assertions on canonical responses.
- **Risk-based priority:** P0 = anchor `GET /users/2` and login; P1 = create/update/delete and pagination; P2 = boundary cases and `delay`; P3 = negative resource lookups.

---

## 4. Entry / exit criteria

- **Entry:**
  - Network reachability to `https://reqres.in` from the runner.
  - `x-api-key: reqres-free-v1` header present.
  - Node.js 20+, dependencies in `automation/api-js/package.json` installed.
- **Exit:**
  - 100% of P0/P1 cases executed; results captured under `automation/reports/`.
  - Each failure documented with **expected vs actual** + log evidence per `rules/reporting.rules`.
  - Traceability matrix (`testcases/TRACEABILITY.md`) up to date.

---

## 5. Environments & configuration

| Name | Base URL | Auth | Notes |
|------|----------|------|-------|
| Live | `https://reqres.in` | `x-api-key: reqres-free-v1` | Public shared host; do not assert on persisted data. |

- Configuration knobs (env vars):
  - `REQRES_BASE_URL` — reqres.in base URL from `.env`
  - `REQRES_API_KEY` — reqres.in API key from `.env`
  - `REQUEST_TIMEOUT_S` — per-request timeout (default 15s, applied via `automation/api-js/src/settings.ts`)
- **Secrets:** none required; `reqres-free-v1` is a public free key.

---

## 6. Roles & responsibilities

| Role | Responsibility |
|------|----------------|
| QA Automation Lead (agent) | Spec ingest, manual cases, automation, execution, reporting |
| Human reviewer | Resolve **Clarification Needed** items, sign off |

---

## 7. Schedule & milestones

Single iteration in this session: SPEC → Test Plan → Manual cases → Automation → Execution + report.

---

## 8. Risks & mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Public host downtime / throttling | Flaky CI runs | Sequential execution; tests are idempotent; consider mocking layer if quota issues arise |
| `x-api-key` rotation | All tests 401 | Centralise key in `settings.py` env var |
| Spec drift (reqres.in changes payload shape) | False failures | Schema assertions are minimal (required keys, types) — easy to maintain |
| Latency variance for `delay=` | Intermittent | Assert `>= delay - 0.5s` lower bound, generous upper bound from `REQUEST_TIMEOUT_S` |

---

## 9. Traceability (high level)

| FR-ID | Planned TC IDs | Automation layer |
|-------|----------------|------------------|
| FR-01 | TC-REQRES-001, TC-REQRES-002, TC-REQRES-003, TC-REQRES-004 | API-JS (`automation/api-js/tests/reqresUsersList.test.js`) |
| FR-02 | TC-REQRES-005, TC-REQRES-006, TC-REQRES-007 | API-JS (`automation/api-js/tests/reqresUsersGet.test.js`) |
| FR-03 | TC-REQRES-008 | API-JS (`automation/api-js/tests/reqresUsersGet.test.js`) |
| FR-04 | TC-REQRES-009, TC-REQRES-010 | API-JS (`automation/api-js/tests/reqresUsersWrite.test.js`) |
| FR-05 | TC-REQRES-011, TC-REQRES-012 | API-JS (`automation/api-js/tests/reqresUsersWrite.test.js`) |
| FR-06 | TC-REQRES-013, TC-REQRES-014 | API-JS (`automation/api-js/tests/reqresUsersWrite.test.js`) |
| FR-07 | TC-REQRES-015 | API-JS (`automation/api-js/tests/reqresUsersWrite.test.js`) |
| FR-08 | TC-REQRES-016 | API-JS (`automation/api-js/tests/reqresUsersList.test.js`) |
| FR-09 | TC-REQRES-017 | API-JS (`automation/api-js/tests/reqresResources.test.js`) |
| FR-10 | TC-REQRES-018, TC-REQRES-019 | API-JS (`automation/api-js/tests/reqresResources.test.js`) |
| FR-11 | TC-REQRES-020 | API-JS (`automation/api-js/tests/reqresAuth.test.js`) |
| FR-12 | TC-REQRES-021 | API-JS (`automation/api-js/tests/reqresAuth.test.js`) |
| FR-13 | TC-REQRES-022 | API-JS (`automation/api-js/tests/reqresAuth.test.js`) |
| FR-14 | TC-REQRES-023 | API-JS (`automation/api-js/tests/reqresAuth.test.js`) |
| FR-15 | TC-REQRES-024 | API-JS (`automation/api-js/tests/reqresAuth.test.js`) |
| FR-16 | (per-test `assertJsonContentType` in `reqres*.test.js`) | API-JS |
| FR-17 | Not automated until app/premium endpoint scope is confirmed | API-JS gap |

Detail (TC-ID ↔ file ↔ test name) maintained in `testcases/TRACEABILITY.md`.

---

## 10. Reporting

- After execution: Vitest default output plus JUnit at `automation/reports/api-js-junit.xml`; coverage from `npm run test:coverage` lands under `automation/api-js/coverage/`.
- For each failure, `rules/reporting.rules`: **expected** (from this plan / SPEC) vs **actual** (from response status/body/schema errors).

---

## 11. Gaps / Clarifications carried from SPEC §7

- C-01 to C-05 (see `SPEC-REQRES_API.md`) remain open. Tests in this plan **assert only documented behaviour** and avoid asserting where the spec is silent.
