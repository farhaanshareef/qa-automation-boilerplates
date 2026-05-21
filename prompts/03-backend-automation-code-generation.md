# Backend / API automation code generation (manual TC → pytest)

**Task:** Convert the provided **manual API test cases** (`testcases/TC-<FEATURE>.md`) into automated pytest tests under **`automation/backend/`**, one TC at a time, with **1:1 manual ↔ automated** traceability.

> **Stack contract:** Python 3.11+ · pytest · requests · responses · python-dotenv. Layout: **`automation/backend/`** per **`.cursor/skills/qa-api-automation/SKILL.md`** and **`prompts/02-backend-automation-framework.md`**. **Do not** generate JavaScript / Jest / Mocha / Supertest / Axios — that pattern is **deprecated** in this kit.

**Read this fully. Follow it exactly.**

## 1. Analysis first

Before writing any code:

- Read the **entire** target manual file (`testcases/TC-<FEATURE>.md`) and the matching **`documents/input/SPEC*.md`**.
- For each TC-ID record: actor / role, preconditions, request (method + path + headers + body), assertions, post-conditions, and linked **FR-ID**.
- Determine **execution order** along the user/data journey: **prerequisites → main action → post-requisites / cleanup last**.
- For anything ambiguous (undocumented status code, undefined limit, missing field), open a **`## Clarification Needed`** entry in the TC file rather than inventing behaviour (`.cursor/rules/manual-qa-rules/01-global-qa-rules.mdc`).

## 2. Journey-driven, one-at-a-time generation

Generate **one TC-ID** end-to-end before moving to the next:

1. Implement / extend the client method.
2. Add the payload / schema / helper if needed.
3. Write the pytest test with TC-ID in docstring.
4. Run only that test — `pytest tests/test_<surface>_<slice>.py::test_tc_<id>_<slug> -v`.
5. Fix until green; then run twice more for **three consecutive passes** (`.cursor/rules/automation-architecture.rules.mdc` — *Execution stability*).
6. Update `testcases/TRACEABILITY.md` and mark the manual case **status = Automated**.
7. Then move to the next TC-ID.

## 3. File placement (no actor folders)

Tests live under **`automation/backend/tests/`** in files named `test_<surface>_<slice>.py` (e.g. `test_reqres_users_get.py`, `test_reqres_login_negative.py`). Group by **API surface + slice / feature**, not by actor. Role is conveyed via fixtures or payload data, not folders.

## 4. Mandatory TC-ID tagging

Each test **must**:

- Carry the TC-ID as the **first line of the test docstring**, e.g.:

  ```python
  def test_tc_reqres_010_get_user_id_2():
      """TC-REQRES-010 — anchor endpoint returns canonical user schema."""
  ```

- Reference the spec FR-ID(s) in the **module docstring** at the top of the file:

  ```python
  """Reqres.in — single user GET. Covers TC-REQRES-010..013. Spec FR-02, FR-03."""
  ```

- The TC-ID must match `testcases/TC-<FEATURE>.md` **exactly**.

## 5. Framework rules

- **Python + pytest only.** Use `requests` for live HTTP and `responses` for deterministic mocks. No `httpx`, `aiohttp`, or async frameworks unless the spec demands streaming/SSE.
- **Arrange → Act → Assert** in every test, with a blank line between phases.
- **Do not hardcode** URLs, paths, headers, secrets, or status messages — read from `settings.py`, the client class, or `payloads/`.
- **No `time.sleep`** for synchronisation; rely on the server's own `delay` contract or condition-based polling helpers in `utils/`.
- Type hints on new functions; small, single-responsibility tests.

## 6. Reusability

- **Endpoints / paths** live as constants on the **client class** (`USERS_PATH`, `LOGIN_PATH`, etc.) — not inline strings in tests.
- **Payloads** come from `payloads/<surface>_payloads.py` (named constants or factories), not literal dicts in tests.
- **Dynamic data** (timestamps, UUIDs, randomised emails) comes from `utils/` helpers — never `random.*` calls in test bodies.
- **Headers / auth** are built by the client; tests should not assemble them.
- **No duplicated logic** across tests — refactor to client/helpers when the second occurrence appears.

## 7. Assertions and logging

- Use shared helpers from `utils/assertions.py` (e.g. `assert_status_in`, `assert_not_server_error`, `assert_matches_schema`) where they exist; add new ones there if reused.
- Always assert **status**, **structure** (key presence or schema), and any **business-critical fields** named in the TC.
- Per-suite stdout/stderr is captured by the orchestrator into `automation/backend/logs/seq_*.log`. Do **not** add `print(...)` calls for debugging — use `caplog` or include the response excerpt in the assertion message:

  ```python
  assert r.status_code == 200, r.text[:500]
  ```

- **Redact** `Authorization`, `x-api-key`, `Cookie`, `Set-Cookie` from any header dump (`.cursor/rules/secrets-and-env.rules.mdc`).

## 8. Independence and dependencies

- Tests must be **independent and idempotent**. No hidden ordering between tests.
- Use **fixtures** (`conftest.py` or test-local) for setup/teardown; do not rely on prior test side-effects.
- For data created during a test (e.g. `POST /users`), clean up in a finalizer when the API supports `DELETE`. Otherwise, document the persistence in the test docstring.

## 9. Live vs mocked mode (pick one per file)

- **Live mode (default when credentials are present):** mark each test with `@requires_live_<surface>` from `utils/<surface>.py` so missing keys / unreachable hosts produce a clean **skip** with a clear reason — never silent failure.
- **Mocked mode:** decorate with `@responses.activate` and register expected interactions:

  ```python
  import responses
  from clients.catalog_client import CatalogClient

  MOCK = "http://catalog-mock.test"

  @responses.activate
  def test_tc_cat_001_lists_categories():
      """TC-CAT-001 — categories list returns 200 + array shape."""
      responses.add(responses.GET, f"{MOCK}/v1/categories",
                    json=[{"id": "c1", "name": "Electronics"}], status=200)
      r = CatalogClient(base_url=MOCK).get_categories()
      assert r.status_code == 200
      assert r.json()[0]["id"] == "c1"
  ```

Do **not** mix live calls and `responses` mocks in the same test.

## 10. Manual ↔ automated traceability

After **each** automated test is implemented, placed, and green:

- Update `testcases/TC-<FEATURE>.md` for that TC-ID: set **Status = Automated** (preserve the original wording for audit).
- Update `testcases/TRACEABILITY.md` row: **TC-ID ↔ FR-ID ↔ spec doc ↔ test plan ↔ automation file ↔ test name**.
- If parameterising one manual case into multiple variants, use `@pytest.mark.parametrize` and keep the same TC-ID — note the variants in the docstring.
- No duplicate automation for the same TC-ID.

## 11. Execution discipline

Generate **one TC-ID at a time**. Do not start the next until **all** of the following are true for the current one:

- Implementation complete (client + payload + helper + test).
- TC-ID present in test docstring; module docstring lists FR-IDs.
- File placed under `automation/backend/tests/test_<surface>_<slice>.py`.
- `pytest …::<test>` passes **three** consecutive runs.
- `testcases/TC-<FEATURE>.md` and `testcases/TRACEABILITY.md` updated.
- `automation/backend/.env.example` updated with any new variable, and `settings.py` exposes a typed accessor for it.

## 12. Reporting

After the batch completes, run the orchestrator (or scoped pytest) and confirm:

- `automation/reports/pytest-api-report.html` exists and contains all new TC-IDs.
- `automation/reports/EXECUTION_SUMMARY.md` shows correct totals; `DETAILED_REPORT.md` lists each new TC-ID with log path + duration.
- For any failure, the report records **expected vs actual + evidence** per **`.cursor/rules/reporting.rules.mdc`**.

## 13. Hard don'ts (recap)

- **No** raw URLs / base URLs / secrets in `tests/` or `payloads/`.
- **No** invented endpoints, status codes, or fields.
- **No** `time.sleep` for stability.
- **No** actor-shaped folders (`guest/`, `user/`, `vip-user/`).
- **No** JavaScript / Jest / Mocha / Supertest / Axios output.
- **No** committing `.env`, `*.pem`, `*.key`, `*.p12`, `*.jks`, `secrets.json`, `credentials.json`, `storageState.json`.

**Outcome:** A pytest suite under `automation/backend/` with **journey-ordered**, **TC-ID-tagged**, **secret-safe**, **deterministic** tests that map **1:1** to manual cases in `testcases/TC-*.md` and surface in the standard `automation/reports/` artifacts.
