---
name: qa-api-automation
description: >-
  Authors, runs, and debugs REST API tests under automation/api/ using Python,
  pytest, the requests library, responses (for mocks), and python-dotenv.
  Follows a layered architecture: clients for HTTP surfaces, payloads/schemas
  for data and contracts, utils for helpers, and pytest test files tagged with
  TC-IDs. Supports both live HTTP execution and deterministic responses-mocked
  runs. Applies .cursor/rules/sonar-cloud.rules.mdc at authoring time (clean code,
  type hints, no print/broad except, ≥80% coverage on clients/utils/payloads/schemas).
  Use when the user asks for API automation, backend/contract tests,
  endpoint validation, TC-API-* coverage, `pytest-api-report.html`, or when
  documents/input/PROJECT_CONTEXT.md §2 primary surface is API or Mixed with API.
---

# pytest API automation — this repository

Authoritative contract: **`.cursor/rules/qa-automation-agent.mdc`** — *frameworks in this repo: pytest (API)*. This skill describes **how** to work inside `automation/api/`.

**Related Cursor agents:** **`api-automation-python`** (Python `automation/api/` authoring), **`api-automation-execution`** (run pytest + reports), **`api-automation-failure-analysis`** (pytest failure triage); **`api-automation-js`** (Node/TS `automation/api-js/` authoring), **`api-automation-js-execution`** (run Vitest/Jest + reports), **`api-automation-js-failure-analysis`** (JS API failure triage).

## Constitution — non-negotiable (read before writing any API test)

Every API test the agent or a human generates in this repo **must** honor the rules below. They sit above any convenience preference. Violations are blocking: fix them in the same change or do not merge.

### MUST DO

1. **Validate every aspect of the response** — HTTP status code, body, headers, and schema (JSON Schema under `automation/api/schemas/` where available). A test that only asserts status is **incomplete**.
2. **Cover happy path AND negative / error scenarios for every endpoint** — at minimum one 2xx and one 4xx/5xx (400, 401, 403, 404, 409, 422, 429, 5xx where applicable) per endpoint. Add boundary cases (empty, max length, off-by-one, invalid enum) via parameterization. **For every protected endpoint, also include an unauthorized-access case for each role that must NOT reach it (`401` for unauthenticated, `403` for under-scoped) — see "Role-based coverage and end-to-end journeys" below.**
3. **Store credentials, tokens, and API keys in environment variables** — loaded from `.env` via `automation/api/conftest.py`, read through the typed accessor in `automation/api/settings.py`. No inline literals. See **`.cursor/rules/secrets-and-env.rules.mdc`** §1.
4. **Use module-wise external data files for test data** — payloads and fixtures live in `automation/api/payloads/<module>_payloads.py` (one file per API surface; split into `<module>_<resource>_payloads.py` when a single file grows past ~300 lines or starts mixing unrelated resources). Never hardcode request bodies inline inside `test_*` methods. Cross-module reuse goes in `payloads/_shared.py` or `factories.py` — never copy-paste between module files. The same module-wise rule applies to clients (`clients/<module>_client.py`) and JSON schemas (`schemas/<module>_<resource>.schema.json`).
5. **Assert response time against an SLA on every test** — every test must call `assert_response_time(r)` from `automation/api/utils/assertions.py`. Default threshold **3.0 seconds** (read from `MAX_RESPONSE_TIME_S` in `.env` via `settings.max_response_time_s()`); slower → the test **fails**. Endpoints with a documented different SLA must pass that value explicitly (`assert_response_time(r, max_seconds=5.0)`); they must never silently exceed the default. The check applies in both **live** and **`responses`-mocked** runs.
6. **Assert request body against the response on every write** — every `POST` / `PUT` / `PATCH` test that sends a body must call `assert_request_echoed_in_response(payload, r)` (also in `utils/assertions.py`) so the test confirms the server actually accepted and reflected what was sent. Server-generated fields (`id`, `createdAt`, `updatedAt`, `token`) are excluded automatically; pass `ignore=[...]` for additional service-specific fields. For chained flows, the read-after-write step must re-assert the same payload values via the same helper.
7. **Run generated tests to confirm they pass before handing off** — the suite must complete locally (live or `responses`-mocked) with a clean exit. Capture the `pytest-api-report.html` and the orchestrator Markdown summary per **`.cursor/rules/execution.rules.mdc`** and **`.cursor/rules/reporting.rules.mdc`**. A handoff without a run is not complete.
8. **Satisfy SonarCloud best practices at authoring** — every change under `automation/api/` must comply with **`.cursor/rules/sonar-cloud.rules.mdc`** before handoff (not only after CI fails). Apply the **Sonar pre-handoff checklist** in §7 step 9 and the invariants in **`.cursor/skills/sonar-cloud-skill/SKILL.md`** § *Mandatory clean-code skills*.

### WON'T DO

1. **NEVER hardcode credentials, tokens, or API keys** in test code, payloads, schemas, comments, screenshots, or log lines. Redact sensitive headers (`Authorization`, `x-api-key`, `Cookie`, `Set-Cookie`) before anything reaches `automation/reports/` or `automation/api/logs/`.
2. **NEVER test only the happy path** — always include 4xx/5xx and edge cases for the same endpoint. A PR that adds `test_get_<resource>_200` without at least one negative counterpart fails review.
3. **NEVER modify production API configurations or endpoints** from tests (no destructive calls against shared environments without an explicit opt-in flag + clean-up fixture). Mocks (`responses`) or dedicated test tenants only.
4. **NEVER use `Any` / unchecked types** — for the Python suite, do **not** annotate with `typing.Any`, do not shadow types with `object`, and do not let response JSON flow untyped through assertions. Prefer `TypedDict` / `pydantic` models / explicit `dict[str, <T>]` for response shape. If a TypeScript API client is ever added, the equivalent ban applies to the `any` keyword.
5. **NEVER skip response body or schema validation** — every test asserts at least the **status** + **one body invariant** + (if a schema file exists) **schema compliance**. "Status 200, trust the rest" is not acceptable.
6. **NEVER ship Sonar violations** — no `print`, no broad `except Exception:`, no hardcoded base URLs or credentials, no magic numbers for status/timeouts in test bodies, no duplicated client/payload logic, no public helper without type hints, no `# NOSONAR` / `# noqa` without a linked ticket. Fix in the same change; defer gate remediation to **`.cursor/skills/sonar-cloud-skill/SKILL.md`** only when fixing an existing PR.

### Core responsibilities this skill covers

1. **API test creation** — generate tests for **all REST operations** (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) with happy + negative + boundary + parameterized data-driven cases per endpoint.
2. **Request validation** — assert request methods, headers (`Content-Type`, `Accept`), body formats, query params, path params, and payload schema compliance before sending.
3. **Response assertion** — assert status codes (200, 201, 204, 400, 401, 403, 404, 409, 422, 429, 5xx), body structure + content, response headers (`Content-Type`, `Location`, `ETag`, pagination headers), JSON schema compliance when a `.schema.json` is available, and response-time thresholds for SLAs when the spec states any.
4. **Authentication handling** — Bearer tokens, API keys (header or query), Basic auth, OAuth 2.0 (client credentials, authorization code), token refresh and expiration paths. Credentials routed through `settings.py` accessors only.
5. **Error-scenario testing** — invalid payloads, missing required fields, type coercion failures, oversized requests, unauthenticated / forbidden access, rate-limiting / throttling (`429`, `Retry-After`), clear and structured error bodies (`code`, `message`, `details`).
6. **Role-based coverage and end-to-end journeys** — identify every role in the spec, build an explicit **role × endpoint** authorization matrix, generate per-role cases (positive + under-privileged negative + ownership + token lifecycle), and implement realistic **E2E journeys per role** that also probe forbidden-access at hand-off points. See the dedicated subsection below.
7. **Chained flows and prerequisites** — derive a **producer → consumer** data-flow map, enumerate every journey *flow by flow* with a dedicated `TC-API-E2E-xxx` ID, and feed prerequisite data (tokens, seed IDs, tenants) through **pytest fixtures** whose scope matches the data's lifetime. Intra-journey values flow through a local `JourneyContext` (never globals, never inter-test order dependence). Missing prereqs → `pytest.skip` with a clear reason; broken prereqs → `pytest.fail` before the chain proceeds.

See **§10 Hard don'ts** further down and **`.cursor/rules/api-automation.rules.mdc`** for the implementation-level reinforcement of these rules.

## Approach and methodology

The Constitution above tells you **what** every test must look like. This section tells you **how** to get there — the repeatable workflow to apply on every feature, endpoint, or TC-API-* intake.

### Test design strategy

1. **Understand the API first**
   - Read the OpenAPI/Swagger spec if present (`documents/input/SPEC-*.md`, attached YAML/JSON, or an `openapi.yaml` in the repo).
   - Extract: resources, verbs, request/response schemas, authentication requirements, rate limits and quotas, error contract (`code`/`message`/`details` shape, retryable vs terminal).
   - Record ambiguities as **`## Clarification Needed`** in `testcases/TC-<FEATURE>.md` — **do not guess**. (See `.cursor/rules/manual-qa-rules/01-global-qa-rules.mdc`.)

2. **Categorize test scenarios** — every endpoint gets at least one case per category before it is considered covered:

   | Category | What to cover |
   |----------|---------------|
   | **Happy path** | Valid inputs, canonical success (2xx), expected body shape, default headers. |
   | **Validation** | Missing required fields, wrong types, oversized / malformed payloads, invalid enums, boundary values (min, max, off-by-one). Expect `400` / `422`. |
   | **Authorization** | Unauthenticated (no token → `401`), insufficient scope / wrong role (`403`), expired / revoked token, token-refresh flow where applicable. |
   | **Business logic** | Valid but domain-illegal transitions (e.g. cancel an already-cancelled order), uniqueness conflicts (`409`), dependent-resource preconditions, state-machine edges. |
   | **Error handling** | Upstream 5xx, timeouts, rate-limit responses (`429` + `Retry-After`), partial failures, idempotency key replay. |

3. **Structure test suites** — one file per endpoint or cohesive feature: `automation/api/tests/test_<surface>_<slice>.py`.
   - Group by **endpoint or feature**, not by actor or HTTP verb.
   - Use pytest fixtures (`conftest.py` / module-level) for **setup** (seed data, auth tokens) and **teardown** (clean up anything the test created).
   - Ensure **isolation**: every test must pass **standalone** and in any order — no shared mutable state, no "test B depends on test A".
   - Extract **reusable authentication helpers** into `automation/api/utils/auth.py` (or the relevant client) — do not reimplement token plumbing in each spec.

4. **Implement robust assertions** — in this order for every test:
   1. **Status code** — `assert r.status_code == 201, (r.status_code, r.text[:500])` with a descriptive message.
   2. **Response time SLA (mandatory, every test)** — `assert_response_time(r)` from `utils/assertions.py`. Default ≤ **3.0 seconds** (read from `MAX_RESPONSE_TIME_S` in `.env`); pass `max_seconds=<value>` only when the spec documents a different SLA. The helper raises with the elapsed time + endpoint on failure. Applies to **live and mocked** runs alike.
   3. **Response structure** — verify the body is the **expected type** (dict / list), has required top-level keys, correct pagination/envelope fields. Assert shape **before** assigning into specific fields.
   4. **Request body echoed in response (mandatory for `POST` / `PUT` / `PATCH`)** — `assert_request_echoed_in_response(payload, r)` from `utils/assertions.py`. The helper diffs the sent payload against the response JSON, ignoring server-generated fields (`id`, `createdAt`, `updatedAt`, `token`); pass `ignore=[...]` for service-specific extras. For `PATCH`, only the keys actually sent are asserted (partial update). For chained flows, the **read-after-write** step re-asserts the same payload via the same helper to confirm persistence.
   5. **Values** — only after structure + echo hold, assert concrete field values (id formats, enum membership, monetary precision, timestamps `isinstance(..., str)` + `fromisoformat`).
   6. **Schema compliance** — when `automation/api/schemas/<module>_<resource>.schema.json` exists, run it with `jsonschema.validate(...)`. New endpoints should get a schema file.
   7. **Headers** — `Content-Type`, `Location` (on `201`), `ETag` / `If-None-Match` flows, pagination (`Link`, `X-Total-Count`), rate limits (`X-RateLimit-*`), `Retry-After` on `429`.

   Every assertion includes a descriptive message (or is structured such that pytest's diff is self-explanatory).

   Canonical write-path test (one file per module under `automation/api/tests/`):

   ```python
   # automation/api/tests/test_users_write.py
   from clients.users_client import UsersClient
   from payloads.users_payloads import CREATE_USER_PAYLOAD
   from utils.assertions import (
       assert_request_echoed_in_response,
       assert_response_time,
   )

   def test_tc_users_020_create_user_echoes_payload():
       """TC-USERS-020 — POST /users echoes the submitted body within SLA."""
       payload = CREATE_USER_PAYLOAD                              # module-wise payload
       r = UsersClient().create_user(payload)

       assert r.status_code == 201, (r.status_code, r.text[:500]) # 1. status
       assert_response_time(r)                                    # 2. SLA ≤ 3.0 s
       assert_request_echoed_in_response(payload, r)              # 3. request vs response
       body = r.json()
       assert body["id"], body                                    # 4. server-generated invariant
   ```

### Role-based coverage and end-to-end journeys

Every feature intake begins by asking: **which roles exist, and which endpoints are each role allowed to call?** If the spec doesn't say, treat it as a gap and raise it under `## Clarification Needed` — do not guess (**`.cursor/rules/manual-qa-rules/01-global-qa-rules.mdc`** §7 — Role-and-Permission Rule).

1. **Identify user roles from the spec**
   - Extract every role / persona named in `documents/input/SPEC-*.md`, acceptance criteria, OpenAPI security schemes, or the project's RBAC matrix (e.g. `Guest`, `Authenticated User`, `Manager`, `Admin`, `Service`, `Read-Only`, `API-Key only`).
   - For each role, record: **authentication mechanism** (Bearer, API key, Basic, OAuth scopes), **scopes/claims required**, and the **endpoint list** the role is allowed to reach (verbs + paths + status codes expected).
   - If roles are **not** defined in the spec, do **not** invent them; log a *Clarification Needed* item and cover only what is documented.

2. **Generate a role × endpoint authorization matrix** — one row per (role, endpoint, verb) with the expected outcome. Keep this next to the TC table in `testcases/TC-<FEATURE>.md`. Example shape:

   | Role           | `GET /orders` | `POST /orders` | `DELETE /orders/{id}` | `GET /admin/users` |
   |----------------|---------------|----------------|-----------------------|--------------------|
   | Guest (no auth)| `401`         | `401`          | `401`                 | `401`              |
   | User           | `200` (own)   | `201`          | `403` (not owner)     | `403`              |
   | Manager        | `200` (team)  | `201`          | `200` (team only)     | `403`              |
   | Admin          | `200` (all)   | `201`          | `200`                 | `200`              |

3. **Per role, generate the required cases** — every role gets:
   - **Positive** — the role performs the actions it is authorized for (2xx with the body / state change the spec promises).
   - **Negative (under-privileged access)** — the role calls endpoints **above** its scope and must receive `401` (no/invalid auth) or `403` (authenticated but forbidden), with the correct error body. **This is mandatory, not optional.**
   - **Boundary / ownership** — same role, different resource owner (user A tries to read/modify user B's resource → `403` or `404`, whichever the spec defines). Do not assume — assert the **exact** documented status.
   - **Token-lifecycle** — expired token → `401`; revoked token → `401`; wrong scope → `403`; missing auth header → `401`. One case per signal.

4. **Encode roles once, reuse everywhere** — put role tokens behind accessors in `automation/api/settings.py` (`token_for("admin")`, `token_for("user")`, `token_for("manager")`) backed by `.env` variables (`ADMIN_TOKEN`, `USER_TOKEN`, `MANAGER_TOKEN`, …). Tests take the role name, never a raw token. Missing role tokens should **skip cleanly** with a message naming the `.env` variable (**`.cursor/rules/secrets-and-env.rules.mdc`** §3).

5. **Unauthorized-access sweep (forbidden-by-default test)** — for every protected endpoint, always add:

   ```python
   @pytest.mark.parametrize(
       "role, expected_status",
       [
           pytest.param("guest",  401, id="guest_rejected"),
           pytest.param("user",   403, id="user_forbidden"),
           pytest.param("readonly", 403, id="readonly_forbidden"),
       ],
   )
   def test_admin_endpoint_rejects_non_admin(role, expected_status, client):
       """TC-API-<nnn> — only Admin may call DELETE /admin/users/{id}."""
       r = client.as_role(role).delete("/admin/users/42")
       assert r.status_code == expected_status, (r.status_code, r.text[:300])
       assert r.headers.get("Content-Type", "").startswith("application/json")
       body = r.json()
       assert body.get("code") in {"unauthorized", "forbidden"}, body
   ```

   Each forbidden-access test asserts **status + error-body shape + absence of the privileged side effect** (query state afterwards and confirm nothing was created/mutated).

6. **End-to-end journeys per role** — chain the endpoints the way a real user / service would use them, one journey per role:
   - **Arrange:** obtain the role's token via the auth helper.
   - **Act:** perform the realistic sequence (e.g. *User*: `POST /orders` → `GET /orders/{id}` → `PATCH /orders/{id}` → `DELETE /orders/{id}`).
   - **Assert:** each step's status + schema + the cumulative state (final `GET` reflects earlier mutations).
   - **Teardown:** remove anything the journey created so the next run and parallel workers are unaffected.
   - **Cross-role probe inside the journey:** at a realistic hand-off point, switch to a **lower-privilege** role and attempt the next step — assert `401`/`403` and that the resource is unchanged. This is how we guarantee role boundaries hold not just in isolation but inside real flows.

   Live these tests under `automation/api/tests/journeys/test_<persona>_<flow>.py` or a `journeys/` module alongside the per-endpoint specs. Tag each journey with its TC-ID (e.g. `TC-API-E2E-001`) and list all endpoints it covers in the docstring for traceability.

7. **Report and traceability**
   - Every role-based test and every journey maps to a **TC-ID** in `testcases/TC-<FEATURE>.md` and to a row in `testcases/TRACEABILITY.md` (role column + endpoint list).
   - The authorization matrix itself is part of the manual deliverable — it makes gaps visible to reviewers.
   - Missing/undocumented role behavior stays in `## Clarification Needed`; never inferred.

### Endpoint chaining and prerequisite flows

Real users rarely call a single endpoint. Before a `GET /orders/{id}` test can run, something must have **created** that order; before any protected call can run, something must have **produced the token**. The agent must surface these data dependencies up-front and build the automation around them — not stumble into them mid-run.

1. **Identify chaining endpoints from the spec (mandatory first pass)**

   After listing endpoints, build a **data-flow map** that records which fields one response produces and which subsequent request consumes. Put this in `testcases/TC-<FEATURE>.md` right under the role × endpoint matrix.

   | Producer (endpoint → field)                 | Consumer (endpoint ← field)                         | Carried via          |
   |--------------------------------------------|-----------------------------------------------------|----------------------|
   | `POST /auth/login` → `body.token`          | Every protected call ← `Authorization: Bearer …`   | Session fixture      |
   | `POST /users` → `body.id`                  | `GET /users/{id}`, `PATCH /users/{id}`, …           | Journey context      |
   | `POST /orders` → `body.id`, `body.etag`    | `PATCH /orders/{id}` ← `If-Match`, `DELETE /orders/{id}` | Journey context |
   | `GET /orders` → `body.items[0].id`         | `GET /orders/{id}` (read-only journeys)             | Journey context      |
   | `POST /payments` → `body.transaction_ref`  | `POST /refunds` ← `transaction_ref`                 | Journey context      |

   Flag any value that cannot be produced by an API call (seed data, manually created tenants, vendor keys) as a **prerequisite** — document it in `documents/input/PREREQUISITES-<module>-<feature>.md` per `.cursor/rules/qa-automation-agent.mdc`.

2. **Generate one journey per flow, flow by flow**

   A *flow* is a coherent outcome a specific role achieves by chaining endpoints. Enumerate flows explicitly — do **not** merge unrelated flows into a single mega-test.

   | Flow (TC-ID)                                     | Role   | Chain                                                                          |
   |--------------------------------------------------|--------|--------------------------------------------------------------------------------|
   | `TC-API-E2E-001` — User creates & reads an order | User   | `POST /auth/login` → `POST /orders` → `GET /orders/{id}`                       |
   | `TC-API-E2E-002` — User edits & cancels an order | User   | `POST /auth/login` → `POST /orders` → `PATCH /orders/{id}` → `DELETE /orders/{id}` |
   | `TC-API-E2E-003` — Admin refunds a paid order    | Admin  | `POST /auth/login` → `POST /orders` (as User) → `POST /payments` → `POST /refunds` (as Admin) |
   | `TC-API-E2E-004` — Unauthorized refund is blocked| User   | same chain as 003 but last step `POST /refunds` as User → `403`                |

   Each row becomes **one** pytest test function in `automation/api/tests/journeys/test_<persona>_<flow>.py`, with the chain executed in order and assertions at every step.

3. **Pre-tests run first and hand data forward via pytest fixtures, not via test order**

   *Isolation rule still holds:* one journey = one pytest test function; it owns its chain top-to-bottom. What is legitimately *shared* across tests (and expensive to repeat) moves into **fixtures** whose scope matches the lifetime of the data they produce. **Never** use `pytest-ordering`/`pytest.mark.dependency` to make `test_b` depend on `test_a` — that is a chain of tests, not a fixture, and it breaks the run when `test_a` is deselected or reshuffled.

   Standard fixture scopes for prerequisite data:

   | Scope     | Use for                                                                 | Examples                                        |
   |-----------|-------------------------------------------------------------------------|-------------------------------------------------|
   | `session` | Truly static, read-only prerequisites — auth tokens, feature flags read. | `admin_token`, `user_token`, `tenant_id`        |
   | `module`  | Data reused within one test file only; cheaper than rebuilding per test.| `seeded_catalog`, `fresh_customer`              |
   | `function`| Anything a test **mutates** — must start clean.                         | `new_order`, `draft_invoice`, `throwaway_user`  |

   Write fixtures in `automation/api/conftest.py` (cross-file) or a sibling `conftest.py` under `tests/journeys/`. Each fixture is responsible for its own **teardown** via `yield`.

   Example — session auth fixture used by every journey:

   ```python
   # automation/api/tests/journeys/conftest.py
   import pytest
   from clients.auth_client import AuthClient
   from settings import user_credentials, admin_credentials  # read from .env

   @pytest.fixture(scope="session")
   def user_token() -> str:
       creds = user_credentials()
       if not creds:
           pytest.skip("Set USER_EMAIL / USER_PASSWORD in automation/api/.env")
       r = AuthClient().login(**creds)
       assert r.status_code == 200, (r.status_code, r.text[:300])
       return r.json()["token"]

   @pytest.fixture(scope="session")
   def admin_token() -> str:
       creds = admin_credentials()
       if not creds:
           pytest.skip("Set ADMIN_EMAIL / ADMIN_PASSWORD in automation/api/.env")
       r = AuthClient().login(**creds)
       assert r.status_code == 200, (r.status_code, r.text[:300])
       return r.json()["token"]
   ```

4. **Carry intra-journey data forward with a `JourneyContext`, not globals**

   Inside a single journey test, each step produces values the next step consumes. Keep them in a local object passed through the function (or returned from a helper) — never in module globals.

   ```python
   # automation/api/tests/journeys/test_user_order_lifecycle.py
   import pytest
   from dataclasses import dataclass, field
   from clients.orders_client import OrdersClient
   from payloads.orders_payloads import NEW_ORDER_MIN

   @dataclass
   class JourneyContext:
       """Shared state a journey builds as it progresses."""
       order_id: str | None = None
       etag: str | None = None
       created_resource_ids: list[str] = field(default_factory=list)

   def test_TC_API_E2E_002_user_edits_and_cancels_order(user_token):
       """TC-API-E2E-002 — user creates → reads → edits → cancels an order.

       Chain:
         POST /orders  →  GET /orders/{id}  →  PATCH /orders/{id}  →  DELETE /orders/{id}
       """
       ctx = JourneyContext()
       client = OrdersClient(token=user_token)

       try:
           # Step 1 — create
           r = client.create_order(NEW_ORDER_MIN)
           assert r.status_code == 201, (r.status_code, r.text[:300])
           body = r.json()
           ctx.order_id = body["id"]
           ctx.etag = r.headers.get("ETag")
           ctx.created_resource_ids.append(ctx.order_id)
           assert ctx.order_id and ctx.etag, body

           # Step 2 — read back (verifies producer → consumer linkage)
           r = client.get_order(ctx.order_id)
           assert r.status_code == 200
           assert r.json()["status"] == "draft"

           # Step 3 — edit (consumes etag from step 1)
           r = client.patch_order(ctx.order_id, {"note": "updated"}, if_match=ctx.etag)
           assert r.status_code == 200, (r.status_code, r.text[:300])

           # Step 4 — cancel
           r = client.delete_order(ctx.order_id)
           assert r.status_code == 204, (r.status_code, r.text[:300])

           # Post-chain invariant
           r = client.get_order(ctx.order_id)
           assert r.status_code == 404
       finally:
           # Teardown — remove anything still dangling
           for rid in ctx.created_resource_ids:
               client.delete_order(rid)  # idempotent best-effort
   ```

5. **Pre-test gating — bail early, loud, and skip-aware**

   Before the journey begins, the fixtures (`user_token`, `seeded_catalog`, etc.) must either return the required value or **skip** the test with a clear reason that names the missing `.env` variable or seed file. They must **not** silently return `None` and let the journey fail at step 3 with a confusing error.

   - If an auth fixture returns `None` because a credential is missing → `pytest.skip(...)` naming the variable and the file (same pattern as `requires_live_reqres` in `automation/api/utils/reqres.py`).
   - If a required seed endpoint itself returns non-2xx → fail fast with `pytest.fail(f"prereq POST /tenants failed: {r.status_code} {r.text[:300]}")`. The journey never proceeds on a broken precondition.
   - If the chain crosses **mocked** and **live** segments, split it into two journeys or mock the entire chain — **never** mix inside one test (`.cursor/rules/secrets-and-env.rules.mdc` §1b).

6. **Authoring checklist for every new chained flow**

   - [ ] Producer / consumer table updated in `testcases/TC-<FEATURE>.md`.
   - [ ] Journey listed in the TC table with a dedicated `TC-API-E2E-xxx` ID.
   - [ ] One pytest function per journey, chain executed in order within that function.
   - [ ] Prerequisite data comes from fixtures scoped correctly (`session` / `module` / `function`).
   - [ ] No global state; intra-journey values flow through a `JourneyContext` or return values.
   - [ ] Missing credentials / seeds → `pytest.skip` with a descriptive reason (not a hidden failure).
   - [ ] Teardown cleans up every created resource (try/finally or fixture-owned teardown).
   - [ ] Forbidden-access variant of the same chain exists where another role tries to perform the privileged step (→ `401`/`403`, state unchanged).
   - [ ] `testcases/TRACEABILITY.md` links the journey TC-ID to the journey file + every endpoint touched.

### Best practices (apply by default)

- **Environment variables** — every base URL and credential from `.env` via `settings.py` accessors (**`.cursor/rules/secrets-and-env.rules.mdc`** §1 + §1a). Never inline.
- **Retry logic for transient failures** — a bounded retry helper (`automation/api/utils/retry.py`) that retries only on **transient** signals (`5xx`, connection errors, `429` + `Retry-After`) with exponential backoff and a hard cap. Never retry on `4xx` client errors.
- **Fixtures for common test data** — shared factories for users, tenants, payload builders in `automation/api/payloads/` or a `factories.py` module. Pytest fixtures own lifecycle.
- **Log request/response details on failure** — on any failed assertion, surface the request method + path + redacted headers + truncated response body. Use a `response_debug(r)` helper; never raw-dump secrets.
- **Parameterize for data coverage** — `@pytest.mark.parametrize` with **named** cases (`pytest.param(..., id="missing_email")`) so the report lists meaningful IDs, not indexes. One parameterized test beats ten copy-pasted tests.
- **Mock external dependencies** where the system-under-test calls a third party that is flaky, billable, or cross-tenant — use `responses` with a module-local `MOCK` URL constant (see `.cursor/rules/secrets-and-env.rules.mdc` §1b). Do **not** mix mocked and live calls inside the same test.

### Guidelines and constraints

**Must do**

- Validate the **entire** HTTP response — status, headers, body (+ schema where defined). See Constitution → MUST DO #1.
- Use the **appropriate HTTP method** for each operation (`GET` is idempotent and safe; `POST` creates; `PUT` replaces; `PATCH` partially updates; `DELETE` removes). A test that uses `POST` because it was convenient is wrong.
- Implement proper **authentication** for protected endpoints — and also test the **unauthenticated** / **under-scoped** paths.
- **Test error responses** with specific status codes and error body shape — not just `>= 400`.
- Handle **sensitive data** securely — environment variables only, committed `.env.example` placeholder only, redact before logging or reporting.
- Write **self-documenting test names** — `test_get_user_by_id_returns_404_when_user_missing`, not `test_user_3`. Keep the TC-ID in the **docstring** so the HTML report and traceability matrix line up.
- Keep tests **readable and maintainable** — Arrange-Act-Assert, short bodies, shared helpers in `utils/` / `clients/` / `payloads/`, no clever one-liners in assertions.

**Must not do**

- Do **not** hardcode credentials, tokens, keys, or base URLs anywhere in source.
- Do **not** ignore failed assertions or swallow errors with bare `except:` / `pytest.xfail(strict=False)` to make a suite look green. A failure is signal.
- Do **not** create tests that depend on execution order. Any test must pass in isolation and under `pytest --randomly` (or a pytest-randomly plugin).
- Do **not** mutate shared test data across tests. Each test owns its fixtures; teardown restores state.
- Do **not** expose API keys or tokens in test files, docstrings, parameterize IDs, or failure messages.
- Do **not** skip error-scenario testing because "the happy path already shipped".

### Security considerations

- **Never commit authentication credentials** to version control — `.env`, `*.pem`, `*.key`, `*.p12`, `*.jks`, `secrets.json`, `credentials.json`, `storageState.json` are in `.gitignore` and stay there.
- **Use test-specific accounts and tokens** — a dedicated QA tenant or sandbox account, not a shared human account and not a production service account.
- **Rotate test credentials regularly** — especially after suspected exposure, contributor turnover, or CI runner compromise. Document rotation in the team's secrets vault, not in this repo.
- **Implement proper secret management** — `.env` locally, the runner's encrypted secret store in CI (GitHub Actions secrets, GitLab CI variables, Vault). No copying `.env` files between machines over chat or email.
- **Sanitize sensitive data in test reports** — redact `Authorization`, `x-api-key`, `Cookie`, `Set-Cookie`, and any `token`/`secret`/`password` field in response bodies **before** the helper writes anything to `automation/reports/` or `automation/api/logs/`. The `response_debug(r)` helper is the single place that enforces this.

## 0. Where code lives

| Area | Path |
|------|------|
| Module root | `automation/api/` |
| Pytest entry | `automation/api/pytest.ini` (`--html=../reports/pytest-api-report.html --self-contained-html`) |
| Bootstrap hooks | `automation/api/conftest.py` (adds `automation/api/` to `PYTHONPATH`; loads `.env` via `python-dotenv`) |
| Dependencies | `automation/api/requirements.txt` (`requests`, `pytest`, `responses`, `pytest-html`, `python-dotenv`) |
| Typed settings | `automation/api/settings.py` (single source for base URLs, timeouts, keys, tokens) |
| HTTP clients | `automation/api/clients/<surface>_client.py` (one class per API surface) |
| Test specs | `automation/api/tests/test_<surface>_<slice>.py` (one or more tests per TC-ID) |
| Payloads / fixtures | `automation/api/payloads/<surface>_payloads.py` |
| Schemas | `automation/api/schemas/*.schema.json` (optional JSON Schema) |
| Helpers | `automation/api/utils/` (assertions, env probes, redaction helpers) |
| Per-suite logs | `automation/api/logs/*.log` (written by the orchestrator) |
| Env template | `automation/api/.env.example` (committed placeholders) + `automation/api/.env` (**never committed**) |
| Rules | `.cursor/rules/api-automation.rules.mdc` (authoritative), `.cursor/rules/secrets-and-env.rules.mdc` |
| Architecture layering | `.cursor/rules/automation-architecture.rules.mdc` |
| Reporting | **`.cursor/rules/reporting.rules.mdc`**, **`.cursor/rules/execution.rules.mdc`** |

Follow **`.cursor/rules/qa-automation-agent.mdc`** and **`.cursor/rules/api-automation.rules.mdc`**: **no raw URLs or secrets in test bodies**, **no sleep-based waits for stability**, tag **TC-IDs** in docstrings, update **`testcases/TRACEABILITY.md`** for new cases.

When **writing or extending manual API cases** (before or alongside pytest), apply **`.cursor/rules/manual-qa-rules/02-backend-qa-rules.mdc`** with **`01-global-qa-rules.mdc`** and **`05-output-review-rules.mdc`** (see **`.cursor/rules/manual-qa-rules/README.md`**).

## 1. Install & bootstrap

From the repo root:

```bash
cd automation/api
python3 -m pip install -r requirements.txt
cp .env.example .env        # then edit automation/api/.env with real values
python3 -m pytest --collect-only    # sanity-check discovery
```

Required Python: 3.11+ (matches the other kit layers).

## 2. Secrets, base URLs & credentials (mandatory)

- **All sensitive values — API keys, bearer tokens, usernames, passwords, OAuth secrets, signed URLs, DB connection strings — live in a local `.env` file**, never in source. Authoritative policy: **`.cursor/rules/secrets-and-env.rules.mdc`**.
- **All base URLs are also `.env`-only** — `API_BASE_URL`, `REQRES_BASE_URL`, every `<SERVICE>_BASE_URL` the suite calls. Hardcoded `https?://…` literals in `tests/`, `clients/`, `payloads/`, or `schemas/` are forbidden. The only acceptable URL literal in code is a module-local **mock URL constant** (`MOCK = "http://catalog-mock.test"`) used solely with `responses` and never opened on the network — see §1a / §1b of the secrets rule.
- Per-layer search order for `.env` (loaded by `automation/api/conftest.py` via `python-dotenv`):
  1. `automation/api/.env`
  2. `automation/api/.env.local`
  3. `automation/shared/config/.env`
  4. repo root `.env`
- Ship a committed `automation/api/.env.example` listing **every** variable the suite reads (URLs and secrets alike), with placeholders only and a one-line description (where to obtain the value).
- Read secrets and URLs through a **typed accessor** in `automation/api/settings.py` (`api_base_url()`, `reqres_base_url()`, `reqres_api_key()`, `max_response_time_s()`). Tests and clients **must not** call `os.environ.get(...)` inline.
- Performance threshold: `MAX_RESPONSE_TIME_S` (default `3.0`, exposed via `settings.max_response_time_s()`) drives `assert_response_time(r)`. Per-test overrides go through `assert_response_time(r, max_seconds=<spec value>)`; never hardcode the threshold in test code.
- When a required **secret** is missing, **skip** the affected tests with a message that names the variable and the `.env` file to populate — see the `requires_live_*` skip pattern in `automation/api/utils/reqres.py`. When a required **base URL** is missing, the accessor raises `MissingBaseUrl` at first use — **fail loud, never fall back** to `localhost`.
- Redact `Authorization`, `x-api-key`, `Cookie`, and `Set-Cookie` before any header or response dump is written to `automation/reports/` or `automation/api/logs/`.
- `.env`, `.env.local`, `secrets.json`, `credentials.json`, `*.pem`, `*.key`, `*.p12`, `*.jks`, `storageState.json` **must** be in `.gitignore` and never committed.

## 3. Layered architecture (what lives where)

Apply **`.cursor/rules/automation-architecture.rules.mdc`** — keep **HTTP contracts** (paths, client methods), **payload / fixture data**, and **test orchestration** in separate files.

### 3.1 Typed settings (`settings.py`)

Single source of base URLs, timeouts, keys, and tokens. **Never** hardcode these elsewhere.

```python
# automation/api/settings.py
from __future__ import annotations
import os

def api_base_url() -> str:
    return os.environ.get("API_URL", "http://localhost:3040").rstrip("/")

def request_timeout_s() -> float:
    return float(os.environ.get("REQUEST_TIMEOUT_S", "15"))

def reqres_api_key() -> str:
    for name in ("REQRES_API_KEY", "API_KEY"):
        v = os.environ.get(name, "").strip()
        if v:
            return v
    return ""
```

### 3.2 Client objects (`clients/<surface>_client.py`)

**One class per API surface.** Encapsulates URL building, headers, and timeouts. Tests call `client.method(...)` — never `requests.get(...)` inline.

```python
# automation/api/clients/reqres_client.py (excerpt)
from __future__ import annotations
import requests
from settings import reqres_api_key, reqres_base_url, request_timeout_s

class ReqresClient:
    USERS_PATH = "/api/users"

    def __init__(self, base_url: str | None = None, api_key: str | None = None,
                 session: requests.Session | None = None) -> None:
        self.base_url = (base_url or reqres_base_url()).rstrip("/")
        self.api_key = api_key if api_key is not None else reqres_api_key()
        self.session = session or requests.Session()

    def _headers(self, *, json_body: bool = False, include_api_key: bool = True) -> dict[str, str]:
        h = {"Accept": "application/json"}
        if json_body:
            h["Content-Type"] = "application/json"
        if include_api_key and self.api_key:
            h["x-api-key"] = self.api_key
        return h

    def get_user(self, user_id: int | str) -> requests.Response:
        return self.session.get(
            f"{self.base_url}{self.USERS_PATH}/{user_id}",
            headers=self._headers(),
            timeout=request_timeout_s(),
        )
```

### 3.3 Payloads (`payloads/<surface>_payloads.py`)

Constants or factories for request bodies. No business logic.

```python
# automation/api/payloads/reqres_payloads.py
CREATE_USER_PAYLOAD = {"name": "morpheus", "job": "leader"}
LOGIN_VALID = {"email": "eve.holt@reqres.in", "password": "cityslicka"}
LOGIN_MISSING_PASSWORD = {"email": "peter@klaven"}
```

### 3.4 Helpers (`utils/`)

- `utils/assertions.py` — reusable assertion helpers (`assert_status_in`, `assert_not_server_error`, schema validators).
- `utils/<surface>.py` — surface-specific helpers: skip markers for live mode, redaction helpers, ISO-8601 parsing, etc.

```python
# automation/api/utils/reqres.py (excerpt)
import pytest, requests
from settings import reqres_api_key, reqres_base_url

def _probe_live() -> tuple[bool, str]:
    if not reqres_api_key():
        return False, "REQRES_API_KEY empty (set it in automation/api/.env)"
    try:
        r = requests.get(f"{reqres_base_url()}/api/users/2", timeout=5,
                         headers={"x-api-key": reqres_api_key()})
    except requests.RequestException as exc:
        return False, f"unreachable: {exc.__class__.__name__}: {exc}"
    if r.status_code == 401:
        return False, "401 — key rejected"
    return True, "ok"

_LIVE_OK, _LIVE_REASON = _probe_live()
requires_live_reqres = pytest.mark.skipif(
    not _LIVE_OK,
    reason=f"live reqres.in unavailable ({_LIVE_REASON}); see automation/api/.env.example",
)
```

### 3.5 Tests (`tests/test_<surface>_<slice>.py`)

**Arrange → Act → Assert.** One file per slice (feature or TC group). Tag each test with its TC-ID in the docstring and a brief reference to the spec FR-ID.

```python
# automation/api/tests/test_reqres_users_get.py
"""Reqres.in — single user GET. Covers TC-REQRES-010..013. Spec FR-02, FR-03."""
from utils.reqres import fresh_client, requires_live_reqres

@requires_live_reqres
def test_tc_reqres_010_get_user_id_2():
    """TC-REQRES-010 — anchor endpoint returns canonical schema."""
    r = fresh_client().get_user(2)
    assert r.status_code == 200, r.text[:500]
    body = r.json()
    assert body["data"]["id"] == 2
    for key in ("id", "email", "first_name", "last_name", "avatar"):
        assert key in body["data"]
```

## 4. Two execution modes

### 4.1 Live mode (default when credentials are present)

- Client hits the real base URL (`API_URL`, `REQRES_BASE_URL`, etc.).
- Gated by a `requires_live_*` marker from `utils/<surface>.py` that **skips** with a clear reason if the host is unreachable or the key is rejected (HTTP 401/403/5xx).
- Good for contract + integration checks against staging/production-like endpoints.

### 4.2 Mocked mode with `responses`

- Client unchanged; tests register expected HTTP responses using the `responses` library (already in `requirements.txt`).
- Deterministic, network-free, safe for CI when the real host is unavailable or rate-limited.

```python
# automation/api/tests/test_categories.py (existing example)
import responses
from clients.catalog_client import CatalogClient

MOCK = "http://catalog-mock.test"

@responses.activate
def test_tc_cat_001():
    responses.add(
        responses.GET, f"{MOCK}/v1/categories",
        json=[{"id": "c1", "name": "Electronics", "description": "d"}],
        status=200,
    )
    r = CatalogClient(base_url=MOCK).get_categories()
    assert r.status_code == 200
    assert r.json()[0]["id"] == "c1"
```

Pick **one** mode per test file; do not mix mocked and live calls in the same test.

## 5. TC-ID tagging & traceability

- Every automated test **must** reference the same TC-ID as `testcases/TC-*.md` and `testcases/TRACEABILITY.md`.
- Put the TC-ID in the docstring **first line** (the orchestrator's per-test log name is derived from the pytest node id).
- Update `testcases/TRACEABILITY.md` in the same change as a new or renamed test.
- No duplicate automation for the same TC-ID unless parameterized variants are explicit (`@pytest.mark.parametrize`).

## 6. Commands (from repo root)

```bash
# Install
cd automation/api && python3 -m pip install -r requirements.txt

# Run full suite with the kit's HTML report (path from pytest.ini)
cd automation/api && python3 -m pytest -v
# Output: automation/reports/pytest-api-report.html

# Run a focused report for one feature (dedicated HTML file)
cd automation/api && python3 -m pytest tests/test_reqres_*.py -v \
    --html=../reports/reqres-api-report.html --self-contained-html

# Run a single TC-ID node
cd automation/api && python3 -m pytest tests/test_reqres_users_get.py::test_tc_reqres_010_get_user_id_2 -v

# Full orchestrator (API + Frontend + Mobile), sequential per node
cd automation && python3 scripts/run_sequential_and_report.py
# Outputs: automation/reports/EXECUTION_SUMMARY.md, DETAILED_REPORT.md,
#          COVERAGE_REPORT.md, last_run.json, pytest-api-report.html
```

## 7. Adding a new test (checklist)

1. **Spec / manual case** in `documents/input/SPEC*.md` + `testcases/TC-<FEATURE>.md` (Phase A/B of .cursor/rules/qa-automation-agent.mdc).
2. **Client method** in `automation/api/clients/<surface>_client.py` (add to existing client when the surface already exists).
3. **Payload / schema** as needed in `payloads/` / `schemas/`.
4. **Helpers / skip marker** in `utils/<surface>.py` if the surface is new (live-probe, redaction, timestamp parser).
5. **Test file** `tests/test_<surface>_<slice>.py` — Arrange/Act/Assert, TC-ID in docstring.
6. **Environment variables** — add to `automation/api/.env.example` **and** to the `settings.py` accessor. Never hardcode.
7. **Traceability** — update `testcases/TRACEABILITY.md` (TC-ID ↔ file ↔ test name).
8. **Run** — `python3 -m pytest tests/test_<surface>_<slice>.py -v` → fix → repeat until green on the live environment (or deterministic in mocked mode). After a new or materially changed test, run three consecutive successful passes per `.cursor/rules/automation-architecture.rules.mdc` *Execution stability*.
9. **Sonar pre-handoff** — before declaring the change done, verify **`.cursor/rules/sonar-cloud.rules.mdc`**:

   ```bash
   cd automation/api && \
     python3 -m pytest tests/test_<surface>_<slice>.py -v \
       --cov=clients --cov=utils --cov=payloads --cov=schemas \
       --cov-report=term-missing \
       --cov-report=xml:coverage.xml \
       --junitxml=../reports/pytest-junit.xml
   ```

   Confirm: no literal URLs/secrets in touched files; `logging` not `print`; no broad `except`; type hints on new public helpers in `clients/` / `utils/` / payload factories; duplicated logic extracted; touched helper paths ≥80% on new code; `.env.example` + `settings.py` updated for any new env var; no unjustified Sonar suppressions.

## 8. Reporting

- **Per-run HTML:** `automation/reports/pytest-api-report.html` (default, from `pytest.ini`).
- **Feature-focused HTML:** pass `--html=../reports/<feature>-api-report.html --self-contained-html` to `pytest`.
- **Orchestrator Markdown:** `automation/reports/EXECUTION_SUMMARY.md` (totals), `DETAILED_REPORT.md` (per-TC table with log path + seconds), `COVERAGE_REPORT.md`, `last_run.json`.
- Follow **`.cursor/rules/reporting.rules.mdc`**: for **each failure**, document **expected vs actual** and link to the log (`automation/api/logs/seq_*.log`). Do not publish a vague "failed".

## 9. CI sketch (GitHub Actions)

```yaml
- uses: actions/checkout@v4
- uses: actions/setup-python@v5
  with:
    python-version: '3.12'
    cache: 'pip'
    cache-dependency-path: automation/api/requirements.txt
- run: python -m pip install -r automation/api/requirements.txt
- name: Run API tests (live)
  env:
    REQRES_API_KEY: ${{ secrets.REQRES_API_KEY }}
    API_URL: ${{ vars.API_URL }}
  run: cd automation/api && python -m pytest -v
- if: always()
  uses: actions/upload-artifact@v4
  with:
    name: api-reports
    path: |
      automation/reports/pytest-api-report.html
      automation/reports/EXECUTION_SUMMARY.md
      automation/reports/DETAILED_REPORT.md
      automation/api/logs/*.log
```

Supply `.env` values via the runner's encrypted secret store — never commit `automation/api/.env`.

## 10. Hard don'ts (implementation-level reinforcement of the Constitution)

- **No** raw URLs or secrets in `tests/`, `payloads/`, `schemas/`, or log files.
- **No** happy-path-only test files — every endpoint covered must also assert at least one 4xx/5xx counterpart and one boundary case (see **Constitution → MUST DO #2**).
- **No** status-only assertions — every test asserts **status + response time + body invariant + schema** (when a `.schema.json` exists). A "status 2xx, rest untouched" test fails review (see **Constitution → WON'T DO #5**).
- **No** test without `assert_response_time(r)` — the 3.0 s SLA gate (or the spec's documented value) is mandatory on every response, in live and mocked runs alike (see **Constitution → MUST DO #5**).
- **No** `POST` / `PUT` / `PATCH` test without `assert_request_echoed_in_response(payload, r)` — every write must prove the server actually accepted what was sent, not just that it returned a 2xx (see **Constitution → MUST DO #6**).
- **No** inline request-body `dict(...)` literals inside `test_*` functions — every payload lives in `automation/api/payloads/<module>_payloads.py` (or a per-resource sibling when the module file is large). Cross-module reuse goes in `payloads/_shared.py` (see **Constitution → MUST DO #4**).
- **No** protected endpoint merged without an **unauthorized-access** counterpart per role (`401` for unauthenticated, `403` for under-scoped) and without a spot in the role × endpoint matrix in `testcases/TC-<FEATURE>.md` (see the *Role-based coverage and end-to-end journeys* subsection).
- **No** invented roles — if the spec doesn't define a role or its permissions, log a `## Clarification Needed` entry; do not guess (`.cursor/rules/manual-qa-rules/01-global-qa-rules.mdc` §7).
- **No** cross-test order dependence — never use `pytest-ordering` / `pytest.mark.dependency` to make `test_b` rely on `test_a`. A journey is **one** pytest function that owns its chain top-to-bottom; anything genuinely shared moves into a properly-scoped fixture (see *Endpoint chaining and prerequisite flows*).
- **No** module-level globals to pass state between steps — intra-journey data flows through a local `JourneyContext` (or helper return values). Prereq data (tokens, seeds) flows through **fixtures**, never through hidden globals.
- **No** silent prereq failures — a missing credential/seed **skips** with the `.env` variable + file named; a broken prereq **fails loud before the chain proceeds**, never at a confusing downstream step.
- **No** producer/consumer chain merged without an entry in the data-flow map in `testcases/TC-<FEATURE>.md`.
- **No** `typing.Any` in test code, payload modules, schemas loaders, or client signatures; shape response JSON with `TypedDict` / `pydantic` / explicit `dict[str, <T>]`.
- **No** destructive calls against shared or production APIs from tests — use `responses` mocks or a dedicated test tenant; destructive live operations require an explicit opt-in flag + teardown fixture.
- **No** `time.sleep(...)` as a stability mechanism; use explicit response-ready checks, retries bounded in `utils/`, or the server's own `delay` contract.
- **No** silent assumptions about undocumented fields — mirror the spec's *Clarification Needed* entries in test docstrings.
- **No** mixing `responses` mocks and live calls in the same test.
- **No** committing `.env`, `*.pem`, `*.key`, `*.p12`, `*.jks`, `secrets.json`, `credentials.json`, `storageState.json`.
- **No** handoff without a local run — ship the `pytest-api-report.html` + orchestrator Markdown summary (**Constitution → MUST DO #7**).
- **No** `print(...)` in tracked source — use `logging.getLogger(__name__)` (**Sonar** + **Constitution → MUST DO #8**).
- **No** broad `except Exception:` without re-raise, narrowing, or explicit assertion — Sonar critical (**Constitution → MUST DO #8**).
- **No** magic status codes, timeouts, or retry counts inline in tests — use `settings.py` or module `CONSTANTS` (**Sonar** §3 #4).
- **No** new public client / util / payload factory without type hints on parameters and return value (**Sonar** §3 #10).
- **No** handoff without the §7 step 9 coverage run when `clients/`, `utils/`, `payloads/`, or `schemas/` were added or changed.
