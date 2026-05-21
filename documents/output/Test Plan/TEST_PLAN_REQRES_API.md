# Test plan — Reqres.in Public Test API

**Version:** 0.1  
**Author / role:** QA Automation Lead (agent-generated)  
**Date:** 2026-04-23  
**Spec reference:** `documents/input/SPEC-REQRES_API.md`  
**Context reference:** No `documents/input/PROJECT_CONTEXT.md` for this intake — see *Note on project context* below.  
**Folder:** `documents/output/Test Plan/` (kit convention)

---

## Note on project context

The repository's existing `documents/output/Test Plan/PROJECT_TEST_PLAN.md` covers a different product (VentureDive corporate website). The user has explicitly scoped this intake to the **reqres.in** public API. Per `AGENTS.md` *API-only scope* (active surface = `API`), this plan limits work to the **API** layer (`automation/backend/`) and the manual rules `01-global` + `02-backend` + `05-output-review`. Frontend (`03`) and mobile (`04`) layers are intentionally excluded. Adopters can add `documents/input/PROJECT_CONTEXT.md` later from `templates/PROJECT_CONTEXT_TEMPLATE.md` to formalise this.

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
  - Python 3.11+, dependencies in `automation/backend/requirements.txt` installed.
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
  - `REQRES_BASE_URL` — override base URL (default `https://reqres.in`)
  - `REQRES_API_KEY` — override key (default `reqres-free-v1`)
  - `REQUEST_TIMEOUT_S` — per-request timeout (default 15s, applied via `automation/backend/settings.py`)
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
| FR-01 | TC-REQRES-001, TC-REQRES-002, TC-REQRES-003 | API (`automation/backend/tests/test_reqres_users_list.py`) |
| FR-02 | TC-REQRES-010, TC-REQRES-011 | API (`test_reqres_users_get.py`) |
| FR-03 | TC-REQRES-012, TC-REQRES-013 | API (`test_reqres_users_get.py`) |
| FR-04 | TC-REQRES-020, TC-REQRES-021 | API (`test_reqres_users_write.py`) |
| FR-05 | TC-REQRES-022 | API (`test_reqres_users_write.py`) |
| FR-06 | TC-REQRES-023 | API (`test_reqres_users_write.py`) |
| FR-07 | TC-REQRES-024 | API (`test_reqres_users_write.py`) |
| FR-08 | TC-REQRES-030 | API (`test_reqres_users_list.py`) |
| FR-09 | TC-REQRES-040 | API (`test_reqres_resources.py`) |
| FR-10 | TC-REQRES-041, TC-REQRES-042 | API (`test_reqres_resources.py`) |
| FR-11 | TC-REQRES-050 | API (`test_reqres_auth.py`) |
| FR-12 | TC-REQRES-051 | API (`test_reqres_auth.py`) |
| FR-13 | TC-REQRES-052 | API (`test_reqres_auth.py`) |
| FR-14 | TC-REQRES-053 | API (`test_reqres_auth.py`) |
| FR-15 | TC-REQRES-054 | API (`test_reqres_auth.py`) |
| FR-16 | TC-REQRES-060 | API (`test_reqres_contract.py`) |
| FR-17 | TC-REQRES-061 | API (`test_reqres_contract.py`) |

Detail (TC-ID ↔ file ↔ test name) maintained in `testcases/TRACEABILITY.md`.

---

## 10. Reporting

- After execution: orchestrator Markdown under `automation/reports/` (`EXECUTION_SUMMARY.md`, `DETAILED_REPORT.md`, `COVERAGE_REPORT.md`, `last_run.json`) and `pytest-api-report.html`.
- For each failure, `rules/reporting.rules`: **expected** (from this plan / SPEC) vs **actual** (from response body / log evidence under `automation/backend/logs/`).

---

## 11. Gaps / Clarifications carried from SPEC §7

- C-01 to C-05 (see `SPEC-REQRES_API.md`) remain open. Tests in this plan **assert only documented behaviour** and avoid asserting where the spec is silent.
