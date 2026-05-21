# API Automation PR Review — HEAD snapshot (2026-04-29)

> **Note on scope.** No open pull request was supplied. The user asked for a review of *the current code at HEAD*, so this deliverable applies the rule **`.cursor/rules/api-automation-pr-review.rules.mdc`** as a snapshot review against the working tree under `automation/backend/`. Issue IDs are namespaced `APR-HEAD-NNN` and remain stable across re-reviews of the same SHA. When this is repeated against a real PR, switch to `APR-<PR>-NNN`.

| Item | Value |
|---|---|
| Mode | HEAD snapshot review (no PR) |
| Branch / commit reviewed | `develop` @ `967f8488173a9417ab38e3236d259469d323de51` |
| Reviewer | agent (model: Claude Opus 4.7) |
| Date | 2026-04-29 |
| Files reviewed (count + buckets) | **22** — tests: 10, clients: 2, payloads: 1, schemas: 1, utils: 2, conftest: 1, settings: 1, pytest.ini: 1, requirements.txt: 1, .env.example: 1, README (payloads): 1 |
| Linked TC-API IDs | TC-REQRES-001 … 061 (22 IDs in `testcases/TRACEABILITY.md`); plus orphan TC-CAT-001/002, TC-PRD-001…005, TC-SUG-001/002, TC-VIP-001/003, TC-NEG-003 (12 orphans, **not** in TRACEABILITY.md) |
| Linked SPEC | `documents/input/SPEC-REQRES_API.md` (FR-01 … FR-17 + clarifications C-01 … C-05) |
| Project surface | **Unknown** — `documents/input/PROJECT_CONTEXT.md` / `PROJECT_CONTEX.md` not present (recorded in §8). Inferred **API** from SPEC §1 *Primary surface*. |

---

## 1. Critical Issues

| Issue ID | Category | Severity | Confidence | File::line | Cited rule | Expected vs Actual | Suggested fix |
|---|---|---|---|---|---|---|---|
| APR-HEAD-001 | Hardcoded Data | Critical | High | `automation/backend/settings.py:54` | `secrets-and-env.rules.mdc §1a` ("missing base URL must **fail loud at config time**; do not silently default") + `qa-api-automation` Constitution MUST DO 3 | **Expected:** `reqres_base_url()` raises when `REQRES_BASE_URL` is unset, the same way `api_base_url()` does. **Actual:** literal default `os.environ.get("REQRES_BASE_URL", "https://reqres.in")` keeps the suite "working" even when `.env` is missing — that defeats the whole reason secrets are env-only. | Replace the inline default with `_required_url("REQRES_BASE_URL", "e.g. https://reqres.in")`. The committed `.env.example` already lists `REQRES_BASE_URL=https://reqres.in` so adopters get the value the moment they run `cp .env.example .env`. Update the docstring to drop the "defaults to" language. |
| APR-HEAD-002 | Assertions / Coverage | Critical | High | `automation/backend/tests/test_auth.py:31-35`, `:39-43` | `qa-api-automation` Constitution MUST DO 1 + 2 (status-only is incomplete; negative + happy paths must be **distinguishable**) + `api-automation.rules.mdc` *Functional Coverage* | **Expected:** the negative auth case asserts a single failure code (e.g. `assert r.status_code == 401`) and the body shape (`{"error": …}`). **Actual:** `assert r.status_code in (200, 401, 403) and r.status_code < 500` — the assertion would pass even if the API returned `200` to an invalid token (a real auth bug) **or** if the mocked response weren't applied at all. Same problem in `test_tc_neg_003` (`200, 401, 403`). | Tighten each test to one expected status and one body invariant. `test_tc_vip_003`: `assert r.status_code == 401`, `assert r.json() == {"error": "unauthorized"}`. `test_tc_neg_003`: pick the documented behavior for unauthenticated `GET /v1/products` and assert it deterministically. Mocked tests have full control of the response — there is no excuse for an OR-of-statuses assertion. |
| APR-HEAD-003 | Assertions / Coverage | Critical | High | `automation/backend/tests/test_products.py:55-60` | Same as APR-HEAD-002 | **Expected:** `test_tc_prd_005` asserts that a malformed `page=invalid` returns the documented 400 + body shape. **Actual:** `assert r.status_code in (200, 400) and r.status_code < 500` — passes even if invalid page silently returned 200 with the full list. | Mocked test → assert `400` and the documented error envelope (`{"error": "bad"}` matches the mock; align with the SPEC if there is one). Remove the `< 500` redundancy. |
| APR-HEAD-004 | Assertions / Coverage | Critical | High | `automation/backend/schemas/category_list.schema.json` (referenced from no test) + `automation/backend/tests/test_categories.py` + `automation/backend/tests/test_products.py` + `automation/backend/tests/test_suggestions.py` | `qa-api-automation` Constitution MUST DO 1 (c) — "JSON Schema under `automation/backend/schemas/` where available. A test that only asserts status is incomplete." | **Expected:** when a `*.schema.json` exists, every covering test validates the response against it. **Actual:** `category_list.schema.json` is committed but no test loads it; `jsonschema` is not in `requirements.txt`; product / suggestion responses have **no** schema and no contract test. | (a) Add `jsonschema>=4.21` to `automation/backend/requirements.txt`. (b) Add `automation/backend/utils/schema.py::assert_matches_schema(body, "category_list.schema.json")` and call it from `test_tc_cat_001` / `test_tc_cat_002`. (c) Author `product_list.schema.json` and `suggestions.schema.json` and wire them into the matching tests. (d) Restrict products schema with `additionalProperties: false` once the SPEC clarifies the contract. |
| APR-HEAD-005 | Coverage | Critical | High | `automation/backend/tests/test_categories.py`, `test_products.py`, `test_suggestions.py`, `test_auth.py` (catalog endpoints only) | `qa-api-automation` Constitution MUST DO 2 + `api-automation.rules.mdc` *Functional Coverage* (every protected endpoint must include unauthenticated / under-scoped + 4xx + at least one 5xx for documented error contracts) | **Expected:** for each catalog endpoint at minimum one **2xx happy** + one **4xx validation** + one **401/403 unauth** + one **5xx server-error** case. **Actual:** see Coverage Map §4 — all four cells are partially or fully `Missing` for catalog endpoints; only one fake-bearer case exists across the whole catalog suite. | Author the missing rows from §4. Mocked tests can produce any 4xx / 5xx via `responses.add(..., status=…)`; there is no infrastructure barrier here. |
| APR-HEAD-006 | Security / Logging | Critical | High | `automation/backend/clients/reqres_client.py:36-42`, `automation/backend/utils/reqres.py:35`, `automation/backend/utils/assertions.py:5,9`, `automation/backend/conftest.py` (no logging filter), `automation/backend/pytest.ini:4` | `secrets-and-env.rules.mdc §4` ("Redact sensitive headers (`Authorization`, `x-api-key`, `Cookie`, `Set-Cookie`) before they would appear in logs, snapshots, recordings, or screenshots saved under `automation/reports/`") + `sonar-cloud.rules.mdc §3 #8` | **Expected:** every error / failure assertion message and the `pytest-html` artifact under `automation/reports/pytest-api-report.html` redact `Authorization` / `x-api-key`. **Actual:** assertions print `r.text[:500]` (which can include reflected tokens) and `r.headers` flow into `pytest-html`'s `extra` columns unredacted; nothing in `clients/`, `utils/`, or `conftest.py` filters request / response headers before they would be written. | (a) Add `automation/backend/utils/redact.py::redact_headers(h)` that masks `authorization`, `x-api-key`, `cookie`, `set-cookie` before any log / report sees them. (b) Wire a `logging.Filter` for the kit logger and a `pytest_html_results_table_html` hook to scrub the same headers. (c) Replace ad-hoc `r.text[:500]` strings in assertion messages with `redact_body(r.text)`. (d) Document the rule in `automation/backend/README.md`. |
| APR-HEAD-007 | Traceability | Critical | High | `testcases/TRACEABILITY.md` vs `automation/backend/tests/test_auth.py`, `test_categories.py`, `test_products.py`, `test_suggestions.py` | `automation-architecture.rules.mdc §4` ("**Update** traceability in the **same change** as new or renamed automated tests") | **Expected:** every test in the suite maps to a row in `testcases/TRACEABILITY.md` (TC-ID ↔ file::test). **Actual:** TRACEABILITY lists **only** TC-REQRES-001 … 061 (22 rows). The 12 catalog tests — TC-CAT-001/002, TC-PRD-001…005, TC-SUG-001/002, TC-VIP-001/003, TC-NEG-003 — have **no rows**, no linked SPEC, no linked test plan, and no linked TC-`*.md` file. | Add 12 rows to `testcases/TRACEABILITY.md`. Either (a) link them to `documents/input/SPEC-CATALOG.md` + `testcases/TC-CATALOG.md` if those exist or are planned, **or** (b) write `Spec` = `prompts/00-complete-qa-pipeline.md (kit demo)` + `Test plan` = `TBD` and open `testcases/TC-CATALOG.md` with TBD rows so the matrix is complete. The kit's discipline does not allow tests without traceable IDs. |

---

## 2. Major Improvements

| Issue ID | Category | Severity | Confidence | File::line | Cited rule | Expected vs Actual | Suggested fix |
|---|---|---|---|---|---|---|---|
| APR-HEAD-010 | Test Stability / Performance | Major | High | `automation/backend/utils/reqres.py:48` (`_LIVE_OK, _LIVE_REASON = _probe_live()` runs at **import time**) | `qa-api-automation` *Approach* §3 (fixtures own setup; tests stay isolated) + `automation-architecture.rules.mdc §2` (no infra hidden inside test orchestration) | **Expected:** the live-availability probe runs on demand (e.g. inside a `session`-scoped fixture) so pytest collection stays offline. **Actual:** `_probe_live()` issues an HTTP `GET https://reqres.in/api/users/2` during module import (i.e. during pytest collection), every time — including for **mock-only** runs that have nothing to do with reqres.in. Side effects: collection latency on every CI run, surprising network errors during collection, and the `x-api-key` is sent to a network it doesn't need to reach. | Move the probe into a `@pytest.fixture(scope="session", autouse=False)` that the live decorator consults, **or** make `_probe_live` lazy via `functools.cache` and trigger it from the `requires_live_reqres` `Cond.skipif` callable rather than at import. Keep mock-only runs offline. |
| APR-HEAD-011 | Reusability / Reporting | Major | High | `automation/backend/utils/assertions.py` (entire file unused) + `automation/backend/utils/` (no schema helper, no redact helper) | `automation-architecture.rules.mdc §1` (utils layer holds reusable patterns; tests stay orchestration only) + `qa-api-automation` *Approach* §4 | **Expected:** the suite uses one shared `assert_matches_schema`, `assert_problem_details`, `assert_iso8601`, `redact_headers`. **Actual:** `assert_status_in` / `assert_not_server_error` are defined but **not called** anywhere; `parse_iso8601` is defined in `utils/reqres.py` (right place), but every catalog / mock test asserts status by hand and skips schema entirely. | Move `parse_iso8601` to `utils/assertions.py`, add `assert_matches_schema(body, schema_name)` (loads from `automation/backend/schemas/`) and `assert_problem_details(body, expected_message)`. Refactor at least one test per module to use them as worked examples. Delete `assert_not_server_error` (it's a non-assertion: `< 500` matches all bad requests too). |
| APR-HEAD-012 | Test Stability | Major | Medium | `automation/backend/tests/test_reqres_auth.py:44` | `sonar-cloud.rules.mdc §3 #6` (no deeply nested / dead boolean branches) | **Expected:** `assert "defined users" in error.lower()` (single, case-insensitive check). **Actual:** `assert isinstance(error, str) and "defined users" in error.lower() or "defined users" in error` — the `or "defined users" in error` clause is dead code (the lower-case check already covers all-case-variants), and the precedence (`and …or …`) makes the assertion silently pass when `error` is **not** a string but happens to contain "defined users" via Python's `in` on something stringified. | Replace with `assert isinstance(error, str), error`; `assert "defined users" in error.lower(), f"unexpected error: {error!r}"`. Two clear lines. |
| APR-HEAD-013 | Coverage / Authorization | Major | High | `automation/backend/clients/catalog_client.py` (every method takes `bearer: str | None = None` but no test exercises **role × endpoint** matrix) | `qa-api-automation` Constitution MUST DO 2 ("for every protected endpoint, also include an unauthorized-access case for each role that must NOT reach it") + `api-automation.rules.mdc` *Functional Coverage* | **Expected:** for each catalog endpoint, one anonymous (`bearer=None` → expect 401) + one under-scoped (`bearer="user.token"` → expect 403 if the endpoint is admin-only) + one valid-bearer happy case. **Actual:** only `test_tc_vip_001` passes a fake `bearer="vip.token"`; `test_tc_neg_003` passes no bearer but accepts both `200` and `401/403` (see APR-HEAD-002). | Add `test_tc_cat_001_anonymous_returns_401`, `test_tc_prd_001_anonymous_returns_401`, `test_tc_sug_001_anonymous_returns_401`, and equivalents for under-scoped roles once the spec defines them. Drive responses from `responses.add(..., status=401, …)`. |
| APR-HEAD-014 | Sonar / Code Structure | Major | High | `automation/backend/requirements.txt` + repo root `sonar-project.properties` (absent) | `sonar-cloud.rules.mdc §1 (#7) + §4 + §5` ("Coverage on **new** code in helper / client / util layers ≥ 80 %") | **Expected:** `pytest-cov` produces `automation/backend/coverage.xml` consumed by `sonar.python.coverage.reportPaths`. **Actual:** no `pytest-cov` in `requirements.txt`, no coverage gate run, no `sonar-project.properties` at the repo root. The Sonar quality gate cited by the kit cannot be enforced today. | Add `pytest-cov>=4.1`, append `--cov=clients --cov=utils --cov=payloads --cov=schemas --cov-report=xml:coverage.xml` to `pytest.ini`, and ship the canonical `sonar-project.properties` from `sonar-cloud.rules.mdc §4`. |
| APR-HEAD-015 | Reporting | Major | Medium | `automation/backend/conftest.py:40-43` | `sonar-cloud.rules.mdc §3 #11` (single responsibility) + `automation-architecture.rules.mdc §2` (no hidden side effects in setup) | **Expected:** `REQRES_LIVE` is set explicitly by the operator, not inferred. **Actual:** `conftest.py` mutates `os.environ["REQRES_LIVE"] = "1"` automatically when a key is present. This means a CI job that explicitly sets `REQRES_LIVE=0` to run only mocked tests can be silently flipped to live mode by importing `conftest`. | Remove the auto-set. Document the contract in the `.env.example` header: "`REQRES_LIVE=1` is required to enable live tests; `REQRES_API_KEY` alone is not enough." Update `_live_enabled()` to return `True` only when `REQRES_LIVE == "1"` **and** a key is present. |
| APR-HEAD-016 | Code Structure / Reusability | Major | Medium | `automation/backend/tests/test_auth.py:13-14`, `test_categories.py:11`, `test_products.py:13-14`, `test_suggestions.py:13-14` | `automation-architecture.rules.mdc §1` ("test data … externalize from orchestration: dedicated data modules") + `secrets-and-env.rules.mdc §1b` (mock URL constants are allowed but should be declared once and reused) | **Expected:** `MOCK_BASE_URL` and the precompiled `_RE_PRD` / `_RE_SUG` matchers live in `automation/backend/utils/mocks.py` and are imported. **Actual:** the same `MOCK = "http://catalog-mock.test"` literal appears in 4 files; `_RE_PRD` is duplicated verbatim across `test_auth.py` and `test_products.py` with identical regex bodies. Sonar duplication threshold (`< 3 %`) will report this. | Move to `automation/backend/utils/mocks.py` and import: `from utils.mocks import MOCK_CATALOG_HOST, RE_PRODUCTS, RE_SUGGESTIONS, RE_CATEGORIES`. |
| APR-HEAD-017 | Coverage | Major | Medium | `automation/backend/tests/test_reqres_users_write.py` | `api-automation.rules.mdc` *Functional Coverage* (Validation: missing required fields, oversized / malformed payloads) + SPEC §5 boundary partitions for `name` / `job` | **Expected:** at least one "very long string > 1k chars" + one "unicode" + one "empty body" + one "omitted required field" parametrize row per write verb. **Actual:** only `test_tc_reqres_021_create_user_empty_body` covers a boundary; PUT and PATCH have happy-path only. SPEC §5 explicitly lists these partitions. | Parametrize each write test with an `id` per partition (`empty`, `1k_chars`, `unicode`, `omit_name`, `omit_job`). Mark spec-silent cases with `pytest.skip("Clarification C-01 — server-side validation undefined")` so the count is honest. |
| APR-HEAD-018 | Coverage | Major | Medium | `automation/backend/tests/test_reqres_users_list.py:46-51` (`test_tc_reqres_003_list_users_non_numeric_page`) | `api-automation.rules.mdc` *Functional Coverage* (negative cases must be deterministic when the spec defines behavior) + SPEC §5 (`page` query: `0`, `1`, `2`, `3` beyond last, negative, non-numeric) | **Expected:** non-numeric `page` returns either 200 (coerced) or 400 (rejected) — **and** the test asserts which one is the documented behavior, with the alternative logged under Clarification Needed. **Actual:** `assert r.status_code in (200, 400)` accepts both — same anti-pattern as APR-HEAD-002 but for the live host. | If the spec is ambiguous (it is — see SPEC C-04 / C-05), keep the disjunctive `in (200, 400)` **but** add an `xfail`-style marker tying the case to the clarification, so it surfaces in the report when the host changes behavior. |

---

## 3. Best Practice Suggestions

| Issue ID | Category | Severity | Confidence | File::line | Cited rule | Expected vs Actual | Suggested fix |
|---|---|---|---|---|---|---|---|
| APR-HEAD-020 | Naming | Minor | High | `automation/backend/tests/test_auth.py:18,31,39`, `test_categories.py:15,30`, `test_products.py:18,27,39,47,55`, `test_suggestions.py:18,30`, `test_*` (all catalog tests) | `automation-architecture.rules.mdc §3` (test name = `<TC-ID>_<intent>` so the name carries the intent into reports) | **Expected:** `test_tc_vip_001_unauthenticated_returns_401`, `test_tc_cat_001_categories_happy_path`, etc. **Actual:** every catalog test is named `test_tc_<id>` only; the docstring just repeats the id (`"""TC-VIP-001"""`) — no intent in the test name and no intent in the docstring, so failures in `pytest-api-report.html` say nothing about *what* failed. Reqres tests do this correctly (`test_tc_reqres_010_get_user_id_2`). | Rename catalog tests with the reqres pattern (`test_tc_vip_001_<intent>`). Update the docstring's first line to `"""TC-VIP-001 — happy path GET /v1/products with valid bearer"""` so the kit's TC-ID extractor and report still work. |
| APR-HEAD-021 | Reusability | Minor | Medium | `automation/backend/tests/test_suggestions.py:34-35` (`assert r.status_code == 200 and r.status_code < 500`) | `sonar-cloud.rules.mdc §3 #6` (no nested / dead conditions) | **Expected:** one assertion `assert r.status_code == 200`. **Actual:** the `and r.status_code < 500` clause is dead. Same dead-clause anti-pattern as APR-HEAD-002 but at Minor severity because the test still works correctly. | Drop the redundant clause. |
| APR-HEAD-022 | Coverage | Minor | Medium | `automation/backend/tests/test_reqres_resources.py` | `manual-qa-rules/02-backend-qa-rules.mdc` (boundary cases) + SPEC §5 (`id` partitions: `1`, `12`, `13-22`, `23`, `0`, negative, non-numeric) | **Expected:** boundary IDs covered for `/api/unknown/{id}` the way `test_reqres_users_get.py` covers users (`id=1`, `id=2`, `id=23` 404, `id=0` 4xx). **Actual:** resources only cover happy `id=2` + 404 for `id=23` — boundaries `id=1`, `id=0`, negative are missing. | Add `test_tc_reqres_043_get_resource_id_1_boundary` and `test_tc_reqres_044_get_resource_id_0_boundary` mirroring the user-id pattern. Add corresponding rows to `testcases/TC-REQRES_API.md` and `TRACEABILITY.md`. |
| APR-HEAD-023 | Reporting | Minor | High | `automation/backend/pytest.ini:4` | `reporting.rules.mdc` (junit XML for orchestrator + reproducibility) | **Expected:** `--junitxml=../reports/pytest-junit.xml` so the orchestrator (and Sonar `sonar.python.xunit.reportPath`) can ingest results without scraping HTML. **Actual:** only `--html=…` is wired; junit is missing. | Append `--junitxml=../reports/pytest-junit.xml` to `addopts`. Adopters who run from `npm run testrail:execute (see automation/integration/cli/execute.cjs)` will get a stable machine-readable artifact. |
| APR-HEAD-024 | Documentation | Minor | Medium | `automation/backend/payloads/README.md` (committed; not read for this review beyond filename) + `automation/backend/clients/__init__.py` (empty marker) | `qa-api-automation` *Approach* | **Expected:** a one-paragraph README at `automation/backend/README.md` describing the `clients/` ↔ `payloads/` ↔ `schemas/` ↔ `utils/` layout, where `.env` lives, and how to run mocked vs live. **Actual:** there is a `payloads/README.md` (good) but no top-level orientation for an adopter walking into `automation/backend/` cold. | Add `automation/backend/README.md` summarizing the layout, `.env` setup, and the live-vs-mock toggle. Cross-link from `README.md` at the repo root. |

---

## 4. Coverage Map

> Per rule §4 dimension 11. `Covered` includes the test name(s) for traceability. `Missing` is a Critical / Major. `N/A` requires a one-line reason.

### 4a. Reqres.in endpoints (live, gated by `REQRES_API_KEY`)

| Endpoint | Happy | Validation | Authorization | Business logic | Error handling |
|---|---|---|---|---|---|
| `GET /api/users?page=` | Covered (`test_tc_reqres_001_list_users_page_2`) | Covered (`test_tc_reqres_002_list_users_beyond_last_page`, `test_tc_reqres_003_list_users_non_numeric_page` — but APR-HEAD-018 weakens `_003`) | N/A — endpoint is public per FR-17 | N/A — no business rules | Covered (`test_tc_reqres_030_delayed_list` for `delay`) |
| `GET /api/users/{id}` | Covered (`010`, `011`) | Covered (`013` boundary `id=0`) | N/A — public | N/A | Covered (`012` 404) |
| `POST /api/users` | Covered (`020`) | **Partial** (`021` empty body) — see APR-HEAD-017 (boundary partitions) | N/A — public | N/A | **Missing** — no 5xx / network-error case (mocked test could cover this) |
| `PUT /api/users/{id}` | Covered (`022`) | **Missing** — see APR-HEAD-017 | N/A | N/A | **Missing** |
| `PATCH /api/users/{id}` | Covered (`023`) | **Missing** — see APR-HEAD-017 | N/A | N/A | **Missing** |
| `DELETE /api/users/{id}` | Covered (`024`) | N/A — no body | N/A | N/A | **Missing** — no 404 on delete-after-delete case |
| `GET /api/unknown` | Covered (`040`) | N/A | N/A — public | N/A | N/A |
| `GET /api/unknown/{id}` | Covered (`041`) | **Missing** — see APR-HEAD-022 | N/A — public | N/A | Covered (`042` 404) |
| `POST /api/register` | Covered (`050`) | Covered (`051` missing pwd, `052` unknown email — but APR-HEAD-012) | N/A — public | N/A | **Missing** — no 5xx |
| `POST /api/login` | Covered (`053`) | Covered (`054`) | N/A — public | N/A | **Missing** — no 5xx |
| `GET /api/collections` (premium) | N/A — premium endpoint, agent does not have a paid key | N/A | Covered (`061` 401 without key) | N/A | **Missing** — no 5xx |

### 4b. Catalog endpoints (mocked via `responses`)

| Endpoint | Happy | Validation | Authorization | Business logic | Error handling |
|---|---|---|---|---|---|
| `GET /v1/categories` | Covered (`test_tc_cat_001`) | Covered (`test_tc_cat_002` empty list) | **Missing** — no anonymous / under-scoped case (APR-HEAD-013) | N/A — no business rule documented | **Missing** — no 401, no 5xx (APR-HEAD-005) |
| `GET /v1/products` | Covered (`test_tc_prd_001`–`004`) | **Partial** (`test_tc_prd_005` accepts `200 or 400` — APR-HEAD-003) | **Partial** — only `test_tc_vip_001` (fake bearer) and `test_tc_neg_003` (no bearer, accepts everything) (APR-HEAD-002, 013) | **Missing** — no `category=invalid` / over-page-limit cases | **Missing** — no 5xx (APR-HEAD-005) |
| `GET /v1/products/suggestions` | Covered (`test_tc_sug_001`) | Covered (`test_tc_sug_002` empty list — but APR-HEAD-021) | **Missing** — no anonymous / under-scoped case | **Missing** — no `q=""` / `q=" "` boundary | **Missing** — no 5xx |

**Coverage Map verdict:** 8 cells `Missing` for catalog endpoints, 6 cells `Missing` for reqres write / error-handling. Cannot reach **Approve** until §1 / §2 findings are resolved.

---

## 5. Traceability Check

| TC-ID | Test path | Listed in `testcases/TRACEABILITY.md`? |
|---|---|---|
| TC-REQRES-001 … TC-REQRES-061 (22 IDs) | `automation/backend/tests/test_reqres_*.py` | **Yes** — all 22 mapped to FR + SPEC + test plan + test path |
| TC-CAT-001 | `automation/backend/tests/test_categories.py::test_tc_cat_001` | **No — Critical** (APR-HEAD-007) |
| TC-CAT-002 | `automation/backend/tests/test_categories.py::test_tc_cat_002` | **No — Critical** |
| TC-PRD-001 … TC-PRD-005 | `automation/backend/tests/test_products.py::test_tc_prd_00*` | **No — Critical** (5 missing rows) |
| TC-SUG-001, TC-SUG-002 | `automation/backend/tests/test_suggestions.py::test_tc_sug_00*` | **No — Critical** (2 missing) |
| TC-VIP-001, TC-VIP-003 | `automation/backend/tests/test_auth.py::test_tc_vip_00*` | **No — Critical** (2 missing) |
| TC-NEG-003 | `automation/backend/tests/test_auth.py::test_tc_neg_003` | **No — Critical** |

**Total:** 22 of 34 TC-IDs traced. **12 missing rows** → drives the **Block** recommendation under rule §2 (Approval Recommendation tier), independently of §1 findings.

---

## 6. Run / Sonar Evidence

**pytest run (verified):**

```bash
cd automation/backend && API_BASE_URL=http://api.test REQRES_LIVE=0 REQRES_API_KEY= \
  python3 -m pytest tests -v --no-header
```

**Result:** `12 passed, 23 skipped in 0.28s` (commit `967f848`, agent host).

| Metric | Value |
|---|---|
| Total collected | 35 |
| Passed | 12 (all catalog mocks: `test_auth.py`×3, `test_categories.py`×2, `test_products.py`×5, `test_suggestions.py`×2) |
| Failed | 0 |
| Skipped | 23 (all reqres tests — gated by `requires_live_reqres` because no `REQRES_API_KEY` was set) |
| Run artifacts | `automation/reports/pytest-api-report.html` (regenerated by this run) |

**Per `reporting.rules` — failure narratives:** none, since the run had no failures. The 23 skipped tests' skip reasons name the variable to set (`REQRES_API_KEY` in `automation/backend/.env`) — that satisfies the "skip with clear reason" rule (`secrets-and-env.rules §3`).

**Live run:** *Could not verify* — agent host has no `REQRES_API_KEY`. All 22 traced TC-REQRES tests therefore did not exercise their assertions in this review. Adopters with a live key should re-run `cd automation/backend && python3 -m pytest tests -v` to confirm the 22 reqres tests pass against the live host (the SPEC anchor endpoint `GET /api/users/2` is the canonical sanity check).

**Sonar gate:** *Could not verify* — no `sonar-project.properties` exists at the repo root (this is also called out as APR-HEAD-014). The kit's `sonar-cloud.rules.mdc` quality gate cannot be enforced against this commit.

**Note on the import-time probe:** `utils/reqres.py:48` runs `_probe_live()` during pytest collection. With `REQRES_LIVE=0` this returns immediately (`_live_enabled()` is `False`). With `REQRES_LIVE=1` it would have made an outbound HTTP call during collection — see APR-HEAD-010.

---

## 7. Clarification Needed

**Missing Information**
- `documents/input/PROJECT_CONTEXT.md` (or `PROJECT_CONTEX.md`) is **not present**. The agent inferred *primary surface = API* from `SPEC-REQRES_API.md §1` but cannot confirm responsive / role-matrix / cross-environment expectations. Per `AGENTS.md` *Kit prerequisites*, adopt one from `templates/PROJECT_CONTEXT_TEMPLATE.md`.
- The catalog tests reference TC-CAT, TC-PRD, TC-SUG, TC-VIP, TC-NEG — but no `testcases/TC-CATALOG.md` file exists. Where is the spec these come from? Without it, dimensions 4 (Assertions) and 11 (Coverage) are graded as *low confidence* for the catalog suite.
- `automation/backend/clients/catalog_client.py` exposes `bearer` on every method but the SPEC for the catalog API is absent. What is the auth contract — anonymous allowed? Bearer required? Roles?

**Ambiguities**
- SPEC §6 *Latency* says "No formal SLO published — Clarification Needed", and `test_tc_reqres_030_delayed_list` is the only timing assertion. Is the team OK with no SLO assertions on the regular endpoints, or should `request_timeout_s()` (default 15s) be tightened with an `< X` upper-bound assertion?
- SPEC §3.6 documents the `400` error shape as `{ "error": "Missing password" }`. Should the `register` / `login` tests assert on the **exact** message (currently they do for `_051` / `_054`), or only on the field shape? The exact-message assertion is brittle if reqres.in localizes errors.
- `test_tc_reqres_021_create_user_empty_body` accepts `200` *or* `201` — should the test be split into two parametrized cases with a `Clarification C-01` xfail marker until the host's behavior is pinned?

**Blocked or Untestable**
- All 22 reqres tests skipped in this review because the agent host has no `REQRES_API_KEY`. Cannot confirm the assertions against the live host.
- 5xx error-handling cases for the reqres write endpoints can only be exercised with `responses`-mocked sibling tests; the live host doesn't return 5xx on demand.
- Sonar quality-gate state is not verifiable until APR-HEAD-014 is resolved.

**Assumptions Avoided**
- Did **not** assume the catalog endpoints belong to the same product as the reqres demo — they appear to be the kit-demo catalog (`prompts/00-complete-qa-pipeline.md`).
- Did **not** assume `REQRES_BASE_URL` should default to `https://reqres.in`; the rule and the existing `.env.example` say env-only with fail-loud (APR-HEAD-001).
- Did **not** assume any of the 12 missing TRACEABILITY rows can be silently added — the kit requires the test plan + spec linkage to be filled out, not just the file::test (APR-HEAD-007).

**Clarification Questions**
1. Is there a `documents/input/PROJECT_CONTEXT.md` planned — and what `§2 Primary QA automation surface` value should it carry?
2. What is the canonical spec for the catalog endpoints (TC-CAT / TC-PRD / TC-SUG / TC-VIP)? Should `testcases/TC-CATALOG.md` be authored before the next PR review?
3. Should `REQRES_BASE_URL` continue to enjoy a hardcoded default in code, or move to env-only (rule-aligned) — even though it would require adopters to run `cp .env.example .env` once?
4. Are the catalog endpoints protected by bearer auth in the real product, or is `bearer` a forward-looking parameter that no test should exercise yet?
5. Can the SPEC clarify `name` / `job` server-side validation (clarification C-01) so the parametrized boundary cases for `POST /api/users` can be deterministic?

---

## 8. Approval Recommendation

**Block.** The HEAD snapshot introduces seven Critical issues that fall in zero-tolerance categories per rule §2:

- **`APR-HEAD-001`** — literal `https://reqres.in` default in `settings.reqres_base_url()` (Hardcoded Data — *Block* category).
- **`APR-HEAD-002`** + **`APR-HEAD-003`** — `assert r.status_code in (…)` accepts both happy and negative paths in three mocked tests (Assertions — these tests cannot fail when the code is wrong, which is worse than no test).
- **`APR-HEAD-004`** — `category_list.schema.json` exists but no test validates against it; `jsonschema` is not in `requirements.txt` (Coverage — Constitution MUST DO 1.c).
- **`APR-HEAD-005`** — catalog endpoints have no 4xx / 401 / 5xx negative coverage (Coverage — Constitution MUST DO 2).
- **`APR-HEAD-006`** — `Authorization` / `x-api-key` redaction not wired into the kit logger or `pytest-html` (Security — *Block* category).
- **`APR-HEAD-007`** — 12 catalog tests are missing from `testcases/TRACEABILITY.md` (Traceability — automation-architecture.rules §4 requires the row in the same change).

Plus 9 Major and 5 Minor items in §2–§3. Run evidence is *partially green* (12/12 mock tests pass, 23/23 reqres tests skip cleanly with named env vars) but the live half of the suite is unverified, and the Sonar gate cannot be evaluated until APR-HEAD-014 is shipped.

**Recommended sequence to unblock:**

1. Resolve the 7 Criticals (APR-HEAD-001 / 002 / 003 / 004 / 005 / 006 / 007). Each has a concrete suggested fix in §1.
2. Re-run the agent against the new commit SHA — repeat the same prompt, the `APR-HEAD-NNN` IDs will track which findings are now resolved (commit + line that no longer matches the violation), still open, or newly introduced.
3. Then triage the 9 Major items in §2 in priority order (`010 → 011 → 013 → 014 → 015 → 016 → 017 → 018 → 012`).
4. Once §1 is empty and §2 ≤ 3, the same prompt will recommend **Approve with comments** — assuming live evidence (with `REQRES_API_KEY` set) and the Sonar gate are also captured in §6.

Human handoff: this deliverable is the audit trail. Do **not** post it to a PR comment without removing the redaction guidance — it is meant for the QA / dev team to action, not for the wider repo audience.
