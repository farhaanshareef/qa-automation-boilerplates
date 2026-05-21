# Backend / API automation framework (pytest)

**Task:** Scaffold or extend the **Python + pytest** API automation suite at **`automation/backend/`** so manual cases (`testcases/TC-*.md`) can be converted to executable tests by **`prompts/03-backend-automation-code-generation.md`** and run by the kit orchestrator.

> **Stack contract:** This kit uses **Python 3.11+**, **pytest**, **requests**, **responses** (for mocked runs), **pytest-html**, and **python-dotenv**. See **`AGENTS.md`** (frameworks: pytest API), **`.cursor/skills/qa-api-automation/SKILL.md`** for the canonical layout, and **`.cursor/rules/api-automation.rules.mdc`** for normative rules. Do **not** introduce JavaScript / Jest / Mocha / Supertest / Axios — that pattern is **deprecated** in this repo.

## 0. Pre-flight

1. Read **`documents/input/PROJECT_CONTEX.md`** (or **`PROJECT_CONTEXT.md`**); confirm **§2 Primary QA automation surface** is `API` or `Mixed` with API.
2. Read the relevant **`documents/input/SPEC*.md`** for the target API surface — **do not invent endpoints, fields, or status codes** (`.cursor/rules/manual-qa-rules/01-global-qa-rules.mdc`).
3. Read **`.cursor/skills/qa-api-automation/SKILL.md`** for directory layout and worked examples.
4. Read **`.cursor/rules/secrets-and-env.rules.mdc`** before adding any new credential, key, token, or URL.

## 1. Module location (fixed)

| Area | Path |
|------|------|
| Module root | `automation/backend/` |
| Pytest entry | `automation/backend/pytest.ini` (writes `--html=../reports/pytest-api-report.html --self-contained-html`) |
| Bootstrap hooks | `automation/backend/conftest.py` (PYTHONPATH + `python-dotenv` loader) |
| Dependencies | `automation/backend/requirements.txt` |
| Typed settings | `automation/backend/settings.py` |
| HTTP clients | `automation/backend/clients/<surface>_client.py` |
| Tests | `automation/backend/tests/test_<surface>_<slice>.py` |
| Payloads | `automation/backend/payloads/<surface>_payloads.py` |
| Schemas (optional) | `automation/backend/schemas/*.schema.json` |
| Helpers | `automation/backend/utils/` (assertions, live-mode probes, redaction) |
| Per-suite logs | `automation/backend/logs/seq_*.log` (written by orchestrator) |
| Env template | `automation/backend/.env.example` (committed) + `automation/backend/.env` (**never committed**) |

Do **not** create `backend/backend-automation/`, `test-suite/<actor>/`, `api-endpoints/`, or `payload/` — those are leftovers from the deprecated JS framework.

## 2. Layered architecture (mandatory)

Apply **`.cursor/rules/automation-architecture.rules.mdc`** — keep contracts, data, and orchestration separated:

| Layer | Lives in | Responsibility |
|------|----------|----------------|
| **Settings** | `settings.py` | Typed accessors for `BASE_URL`, timeouts, keys, tokens. Never `os.environ.get(...)` in tests. |
| **Clients** | `clients/<surface>_client.py` | One class per API surface; encapsulates URL building, headers, timeouts, retries. |
| **Payloads / fixtures** | `payloads/<surface>_payloads.py`, `schemas/` | Request bodies and (optional) JSON Schemas. No business logic. |
| **Helpers** | `utils/` | `assertions.py`, redaction helpers, `requires_live_<surface>` skip markers. |
| **Tests** | `tests/test_<surface>_<slice>.py` | **Arrange → Act → Assert**, TC-ID in docstring, no inline URLs / secrets. |

## 3. Secrets & credentials (mandatory)

- All API keys, tokens, usernames, passwords, OAuth secrets, signed URLs, and DB strings live in `.env` files. Authoritative policy: **`.cursor/rules/secrets-and-env.rules.mdc`**.
- `.env` search order (loaded by `automation/backend/conftest.py`):
  1. `automation/backend/.env`
  2. `automation/backend/.env.local`
  3. `automation/integration/config/.env`
  4. repo root `.env`
- Ship a committed `automation/backend/.env.example` listing **every** variable the suite reads, with placeholders only and a one-line description (where to obtain the value).
- Add a typed accessor in `settings.py` (e.g. `def my_service_token() -> str`) for each new secret. Tests/clients call the accessor.
- When a required secret is missing, **skip** affected tests via a `requires_live_<surface>` marker that names the variable and `.env` file. Never fall back to a hardcoded value.
- Redact `Authorization`, `x-api-key`, `Cookie`, `Set-Cookie` before writing to `automation/reports/` or `automation/backend/logs/`.
- Confirm `.env`, `.env.local`, `secrets.json`, `credentials.json`, `*.pem`, `*.key`, `*.p12`, `*.jks`, `storageState.json` are in `.gitignore`.

## 4. Two execution modes

Pick **one mode per test file** — never mix.

| Mode | When | How |
|------|------|-----|
| **Live** | Real backend reachable; staging/prod-like contract checks. | Default; gated by `@requires_live_<surface>` from `utils/<surface>.py`. Skips with a clear reason on 401/403/5xx/unreachable. |
| **Mocked** | CI without network; deterministic contract checks. | Use the `responses` library; register expected requests; client unchanged. |

## 5. Adding or extending a surface (checklist)

For a **new** API surface (no existing client):

1. **Settings** — add `def <surface>_base_url()` and any auth accessors to `settings.py`.
2. **Client** — create `clients/<surface>_client.py` with one class encapsulating headers, paths, timeouts.
3. **Payloads** — add `payloads/<surface>_payloads.py` with named constants/factories.
4. **Helpers** — add `utils/<surface>.py` with a `_probe_live()` and `requires_live_<surface>` marker.
5. **Env template** — extend `automation/backend/.env.example` with every new variable.
6. **Schema (optional)** — add `schemas/<resource>.schema.json` if the spec defines a contract.

For an **existing** surface, extend the existing client / payload module — do **not** fork a parallel one.

## 6. Test-runner expectations

- `pytest.ini` already produces `automation/reports/pytest-api-report.html`. Do not create per-test HTML separately unless requested.
- Tests must be **independent** — no hidden ordering. Use fixtures for setup/teardown.
- **No `time.sleep`** as a stability mechanism. Use the server's own `delay` contract, condition-based polling helpers in `utils/`, or bounded retries justified by **infrastructure** flakes only.
- TC-IDs go on the **first line** of the test docstring (orchestrator log naming relies on the pytest node id).
- After new or materially changed automation, run **three consecutive successful passes** for that test before declaring it stable (`.cursor/rules/automation-architecture.rules.mdc` — *Execution stability*).

## 7. Manual ↔ automation traceability

- Each automated test references the same **TC-ID** as `testcases/TC-*.md`.
- Update **`testcases/TRACEABILITY.md`** in the same change as a new or renamed test (TC-ID ↔ file path ↔ test name).
- Manual cases keep their wording; mark **status = Automated** in `testcases/TC-*.md` only when the test exists and is green.

## 8. Reporting (per `.cursor/rules/reporting.rules.mdc`)

- **Per-run HTML:** `automation/reports/pytest-api-report.html`.
- **Feature-focused HTML:** add `--html=../reports/<feature>-api-report.html --self-contained-html` when running a focused subset.
- **Orchestrator Markdown / JSON:** `EXECUTION_SUMMARY.md`, `DETAILED_REPORT.md`, `COVERAGE_REPORT.md`, `last_run.json` under `automation/reports/`.
- Reports must include **totals** (passed/failed/skipped) and, for each failure, **expected vs actual + evidence** (log path, response excerpt). No vague "failed".
- Reports are **flushed before each run** (`.cursor/rules/execution.rules.mdc` §0).

## 9. Hard don'ts

- **No** raw URLs, base URLs, or secrets in `tests/`, `payloads/`, `schemas/`, or logs.
- **No** `time.sleep` for synchronisation.
- **No** invented endpoints, status codes, or fields — mirror the spec's *Clarification Needed* entries in test docstrings instead.
- **No** mixing `responses` mocks with live calls in the same test.
- **No** JavaScript / Jest / Mocha / Supertest / Axios scaffolding under `backend/`.
- **No** committing `.env`, `*.pem`, `*.key`, `*.p12`, `*.jks`, `secrets.json`, `credentials.json`, `storageState.json`.

## 10. Outcome

A pytest API suite at `automation/backend/` that is **layered**, **secret-safe**, **TC-ID-traceable**, and **runnable** through both `pytest -v` and the kit orchestrator (`npm run testrail:execute (see automation/integration/cli/execute.cjs)`), with HTML and Markdown reports under `automation/reports/`.
