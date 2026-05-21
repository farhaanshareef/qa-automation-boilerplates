# Test plan — reqres.in PATCH & Resource Catalog (delta)

**Version:** 1.0
**Author / role:** QA Automation Lead (agent-generated)
**Date:** 2026-05-21
**Spec reference:** `documents/input/SPEC-REQRES-PATCH-AND-CATALOG.md`
**Context reference:** `documents/input/PROJECT_CONTEXT.md` (§2 = `Mixed` → API surface routed to `automation/backend/`)
**Parent spec:** `documents/input/SPEC-REQRES_API.md`
**Companion baseline plan:** `documents/output/Test Plan/TEST_PLAN_REQRES_API.md`
**Framework registry:** `automation/integration/frameworks.json` (`backend` → Vitest, `tcIdPrefix: TC-REQRES-`)

---

## 0. Hybrid framework note

This kit collapses every API stack under `automation/backend/`. The backend
framework registered in `automation/integration/frameworks.json` is **Vitest
(JavaScript)** with `tcIdPrefix: TC-REQRES-` and `testCasesFile:
testcases.md`. Anywhere the baseline `TEST_PLAN_REQRES_API.md` cites
pytest paths, treat them as historical — this delta authors Vitest tests
under `automation/backend/tests/` and amends the per-framework
`automation/backend/testcases.md`. There is no hand-maintained
`testcases/TRACEABILITY.md` for this backend layer; traceability is
auto-generated into `automation/backend/testrail/mappingStore/caseMapping.json`
by `npm run testrail:import` (the human runs that — this delegation stops
after the writing run).

---

## 1. Introduction & objectives

- **In scope (delta only):** Add automated coverage for two reqres.in
  endpoints that the existing seven-test suite does not yet exercise:
  - `PATCH /api/users/{id}` — partial update with single field, multiple
    fields, and an empty body.
  - `GET /api/unknown` — paginated colour catalog (default page, explicit
    page within bounds, page past the last page).
- **Out of scope (this delta):**
  - All endpoints already covered by `TC-REQRES-001 / 005 / 008 / 009 /
    011 / 015 / 020`. Their test files **must not be modified**.
  - `GET /api/unknown/{id}` and `GET /api/unknown/23` (404). Reserved for
    a future delta per spec §2.3.
  - Frontend (`automation/frontend/`) and mobile (`automation/mobile/`) —
    project context §2 places this delta on the API surface only.

- **Quality objectives:**
  1. Every spec acceptance criterion in §3 of the spec is covered by
     exactly one Vitest test tagged with the planned TC ID in the test
     title literal.
  2. No literal credentials, base URLs, or API keys are introduced — the
     suite continues to use `automation/backend/src/utils/reqres.js`
     `freshClient()` and the typed `.env` accessor in `settings.js`.
  3. The backend `testcases.md` round-trips through
     `automation/integration/testrail/mdParser.cjs` cleanly after the
     four new blocks are appended.

---

## 2. References

| Document | Path |
|---|---|
| Delta specification | `documents/input/SPEC-REQRES-PATCH-AND-CATALOG.md` |
| Parent / full API spec | `documents/input/SPEC-REQRES_API.md` |
| Baseline test plan | `documents/output/Test Plan/TEST_PLAN_REQRES_API.md` |
| Project context | `documents/input/PROJECT_CONTEXT.md` |
| Framework registry | `automation/integration/frameworks.json` |
| Markdown parser contract | `automation/integration/testrail/mdParser.cjs` |
| Sync prompt (canonical) | `automation/prompts/sync-testcases.md` |
| HTTP client | `automation/backend/src/clients/reqresClient.js` |
| Shared assertions | `automation/backend/src/utils/assertions.js` |
| Existing schemas | `automation/backend/src/schemas/reqres_user_update.schema.json`, `reqres_resources_list.schema.json` |

---

## 3. Scope & coverage matrix (delta only)

| Spec AC | Functional area | Coverage type | Planned TC ID | Status before this delta |
|---|---|---|---|---|
| US-001 / AC-001 | PATCH single field | Positive | **TC-REQRES-021** | Block exists in `testcases.md`, no test code |
| US-001 / AC-002 | PATCH multiple fields | Positive | **TC-REQRES-023** | New |
| US-001 / AC-003 | PATCH empty body | Boundary | **TC-REQRES-024** | New |
| US-002 / AC-001 | GET /api/unknown default page | Positive | **TC-REQRES-022** | Block exists in `testcases.md`, no test code |
| US-002 / AC-002 | GET /api/unknown explicit page | Positive | **TC-REQRES-025** | New |
| US-002 / AC-003 | GET /api/unknown past last page | Boundary | **TC-REQRES-026** | New |

**Techniques applied:** equivalence partitioning (body present / partial /
empty for PATCH; page default / in-range / out-of-range for catalog),
boundary value analysis on `page` (1, 2, 999), and contract assertions
via the existing `assertSchema` + `reqres_user_update.schema.json` /
`reqres_resources_list.schema.json`.

**Risk-based priority:** all six cases are P2 (Medium) — they extend
coverage but do not unblock release. The existing `001 / 005 / 020` P0
cases remain untouched.

---

## 4. Entry / exit criteria

- **Entry:**
  - `REQRES_BASE_URL` and `REQRES_API_KEY` populated in
    `automation/backend/.env` (see `automation/backend/.env.example`).
    When the API key is absent, the suite **skips** via the existing
    `test.runIf(hasReqresApiKey())` gate — never silently passes.
  - reqres.in reachable over HTTPS from the runner.
  - `npm install` has been run in `automation/backend/` (Vitest 4.x,
    Ajv 8.x, dotenv 17.x are already declared in `package.json`).
- **Exit (writing run — what this delegation delivers):**
  - All six TC IDs appear in test titles under
    `automation/backend/tests/`.
  - `automation/backend/testcases.md` contains a fully-formed
    `key-value` block for every TC ID (021–026), separated by `---`,
    matching the existing schema (`Test Case ID / Title / Module /
    Actor / Label / Type / Priority / Steps / Expected Result`).
  - The new tests round-trip through `mdParser.cjs` cleanly and the
    Vitest collector recognises them (`vitest --run --reporter=verbose`
    lists every TC ID).
- **Exit (execution — deferred to the human):**
  - `npm run testrail:execute` from `automation/` produces zero
    unexpected failures and publishes results to TestRail + CQM.

---

## 5. Environments & configuration

| Name | Base URL | Auth | Notes |
|---|---|---|---|
| Live | `https://reqres.in` | `x-api-key` (loaded from `REQRES_API_KEY`) | Public shared host; do not assert on persisted data. |

- All configuration knobs (`REQRES_BASE_URL`, `REQRES_API_KEY`,
  `REQUEST_TIMEOUT_S`, `MAX_RESPONSE_TIME_S`) are loaded via the typed
  accessor in `automation/backend/src/settings.js`. No new env variables
  are introduced by this delta, so `automation/backend/.env.example`
  does **not** change.
- **Secrets discipline:** no literal API key or base URL is written into
  source. Missing `REQRES_API_KEY` ⇒ tests skip with the existing
  describe-level reason; missing `REQRES_BASE_URL` ⇒ `MissingBaseUrlError`
  is thrown at config time (fail loud).

---

## 6. Risks & mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| reqres.in rate-limiting | All new tests 429 | Tests are sequential per Vitest default and idempotent; rerun via the kit's `test-filter` mechanism if needed. |
| reqres.in changes PATCH echo (e.g. starts echoing `name`) | False failure on TC-REQRES-021 / 024 | Spec §3 US-001 *Edge Cases* allows `name` to be absent **or** empty — assertions encode that tolerance. Update the spec's `## Clarification Needed` if real behaviour drifts further. |
| Catalog `total_pages` changes | TC-REQRES-026 brittle | Assert `total >= 1` and `data` is empty when `page > total_pages`; do not pin to a specific catalog size. |
| `updatedAt` clock skew | False failure on ISO check | `expectIsoTimestamp` only requires `Date.parse` success; no upper / lower bound is asserted. |

---

## 7. Traceability (delta)

| TC ID | Spec section | Test file | Test name literal |
|---|---|---|---|
| TC-REQRES-021 | US-001 / AC-001 | `automation/backend/tests/reqresUsersPatch.test.js` | `'TC-REQRES-021 — PATCH /api/users/2 partially updates a single field'` |
| TC-REQRES-023 | US-001 / AC-002 | `automation/backend/tests/reqresUsersPatch.test.js` | `'TC-REQRES-023 — PATCH /api/users/2 updates multiple fields'` |
| TC-REQRES-024 | US-001 / AC-003 | `automation/backend/tests/reqresUsersPatch.test.js` | `'TC-REQRES-024 — PATCH /api/users/2 with empty body returns only updatedAt'` |
| TC-REQRES-022 | US-002 / AC-001 | `automation/backend/tests/reqresResources.test.js` | `'TC-REQRES-022 — GET /api/unknown returns paginated catalog with default page'` |
| TC-REQRES-025 | US-002 / AC-002 | `automation/backend/tests/reqresResources.test.js` | `'TC-REQRES-025 — GET /api/unknown?page=2 returns explicit page within bounds'` |
| TC-REQRES-026 | US-002 / AC-003 | `automation/backend/tests/reqresResources.test.js` | `'TC-REQRES-026 — GET /api/unknown?page=999 returns 200 with empty data'` |

The TC-ID ↔ TestRail numeric case ID mapping is rebuilt automatically by
`npm run testrail:import` into
`automation/backend/testrail/mappingStore/caseMapping.json`. This delta
does not hand-edit that file.

---

## 8. Reporting

- **Writing run (this delegation):** no execution reports are produced.
  Verification is limited to Vitest collection (`vitest --run`) to
  confirm the new test titles are discoverable and the existing seven
  tests still load.
- **Full execution (human-driven):** `npm run testrail:execute` from
  `automation/` produces `automation/reports/api-js-junit.xml` and the
  consolidated orchestrator artifacts described in
  `.cursor/rules/execution.rules.mdc` and
  `.cursor/rules/reporting.rules.mdc`.

---

## 9. Gaps / Clarifications

- **None at this time.** Spec §7 explicitly confirms reqres.in's
  documented behaviour for both endpoints is unambiguous. If during
  authoring the agent observed reqres.in returning a non-documented
  shape, it must (per spec §7) append a `## Clarification Needed` row
  to the spec and stop — this delta did not encounter such a case during
  writing.
- **Open carry-over from baseline plan:** clarifications C-01 to C-05 in
  `SPEC-REQRES_API.md` §7 remain open; this delta avoids any assertion
  that would depend on resolving them.
