# OrangeHRM Automation

OrangeHRM UI automation: **pytest + Playwright (Python)** with the same folder layout (`tests/`, `pages/`, `locators/`, …). Node.js remains for TestRail scripts and optional tooling.

## Stack

- Python 3.10+
- pytest + pytest-playwright
- Node.js (TestRail CLI scripts, `config/env.js` for reporters only)

## Project Structure

- `config/` — `constants.py` / `env.py` for pytest; `constants.js` / `env.js` for Node reporters and TestRail tooling
- `locators/` for selector-only modules (Python)
- `pages/` for page objects (Python)
- `assertions/` for reusable checks (Python)
- `utils/` for helpers (Python)
- `fixtures/` reserved (pytest fixtures live in root `conftest.py`)
- `tests/` for automation specs (Python: `tests/<area>/test_*.py`)
- `resources/` for upload test data such as images
- `reporters/` for TestRail and CQM Playwright reporters
- `scripts/` for TestRail import, run creation, and execution commands
- `testrail/` for TestRail API client, markdown parser, mapping store, and result publisher
- `testcases.md` for markdown-based TestRail test case definitions

## Setup

1. Install Node.js 20 LTS or 22 LTS and Python 3.10+.
2. Install Node dependencies: `npm install`
3. Install Python deps: `python3 -m pip install -r requirements-python.txt`
4. Install Playwright browsers: `python3 -m playwright install chromium`
5. Copy `.env.example` to `.env` and set `BASE_URL` and OrangeHRM variables.

## Run Tests (pytest)

| Command | Description |
|---|---|
| `npm test` | `python3 -m pytest tests` |
| `npm run test:smoke` | Smoke tests only (`-m smoke`) |
| `npm run test:headed` | Headed browser |
| `python3 -m pytest tests -q` | Quiet run from repo root |
| `npm run test:report` | HTML + JSON summary under `reports/` (for TestRail + CQM pipeline) |
| `npm run report:push` | After `test:report`: TestRail (`testrail/reporting.py`) + CQM (`cqm/cqm.py`) from `reports/test_summary.json` |

**TestRail markers:** above each UI test use `@pytest.mark.testrail(case_id=<numeric id>)`. The JSON report gains a `results` array (status, elapsed, comment) consumed by `scripts/post_pytest_reporting.py`.

**Legacy live publisher:** set `PYTEST_LEGACY_INTEGRATIONS=1` to re-enable `automation/frontend_python` session hooks (docstring IDs + stub CQM during pytest).

TestRail env for the reporting pipeline supports **`TESTRAIL_BASE_URL`** / **`TESTRAIL_API_KEY`** or the existing **`TESTRAIL_URL`** / **`TESTRAIL_PASSWORD`** (see `testrail/reporting.py`).

For headless runs, use `HEADLESS=true` (pytest-playwright respects it).

> **Note:** The legacy `npx playwright test` flow is disabled (no `*.spec.js` under `tests/`). Use pytest above.

### Full execution with TestRail + CQM integrations

Run all three steps in sequence:

```bash
npm run testrail:import && npm run testrail:create-run && npm test
```

Or use the single shortcut that combines import, run creation, and test execution:

```bash
npm run testrail:execute
```

| Step | Command | What it does |
|---|---|---|
| 1 | `npm run testrail:import` | Parses `testcases.md` and populates `caseMapping.json` with automation ID → TestRail case ID mappings |
| 2 | `npm run testrail:create-run` | Creates a new TestRail run and saves the run ID to `runContext.json` |
| 3 | `python3 -m pytest tests` (or `npm test`) | Runs UI tests — TestRail/CQM for pytest via root `conftest.py` + `automation/frontend_python` when enabled |

Ensure `TESTRAIL_INTEGRATION=true` and `CQM_INTEGRATION=1` are set in `.env` before running.

## TestRail Integration

TestRail integration is driven by `testcases.md`.

Flow:

1. Write or generate structured test cases in `testcases.md`.
2. Import the markdown cases into TestRail.
3. Store the mapping between automation Case IDs and TestRail case IDs.
4. Create a TestRail run.
5. Execute pytest UI tests (`tests/`).
6. Publish results back to the created TestRail run.

The markdown Case ID is the automation traceability key:

```md
## Test Case ID: WEB-LOGIN-001
Title: Verify login with valid credentials
Module: Authentication
Actor: Admin User
Label: Functional
```

The matching pytest test **name or docstring** should include the same ID (used in the node id for TestRail matching), for example:

```python
def test_web_login_001_smoke_user_can_log_in_with_valid_credentials(login_page, app_env):
    """WEB-LOGIN-001 @smoke user can log in with valid credentials."""
    ...
```

TestRail publishing is controlled by `.env`:

```env
TESTRAIL_INTEGRATION=false
TESTRAIL_URL=https://vdqa.testrail.io
TESTRAIL_PROJECT_ID=88
TESTRAIL_USERNAME=your-email@example.com
TESTRAIL_PASSWORD=your-password-or-api-key
TESTRAIL_PROJECT_NAME=sample project
TESTRAIL_RUN_NAME=OrangeHRM Playwright Automated Run
TESTRAIL_ENVIRONMENT=local
TESTRAIL_TESTCASES_FILE=testcases.md
```

`TESTRAIL_RUN_NAME` is the base name. The framework creates the actual TestRail run name dynamically by appending the environment and timestamp, for example:

```text
OrangeHRM Playwright Automated Run - local - 2026-04-28 17:46:00
```

Keep `TESTRAIL_INTEGRATION=false` for normal local runs.

Useful commands:

```bat
npm run testrail:import
npm run testrail:create-run
npm run testrail:execute
```

`testrail:import` reads `testcases.md`, creates or updates cases in TestRail, and writes `testrail/mappingStore/caseMapping.json`.

`testrail:create-run` creates a TestRail run using the mapped cases and writes `testrail/mappingStore/runContext.json`.

`testrail:execute` runs import, creates a run, executes **pytest** (`tests/`), and can publish results when `TESTRAIL_INTEGRATION=true` and Case IDs appear in test node ids.

Tests without a mapped Case ID still run normally but are skipped by the TestRail reporter.

## CQM Integration

CQM publishing is controlled by `.env`:

```env
CQM_INTEGRATION=0
CQM_TIMEZONE=Asia/Karachi
AWS_SECRET_NAME=prod/sonarmetrics/cqm_automation_qa
AWS_REGION=us-east-2
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_SESSION_TOKEN=your-session-token-if-required
SSH_HOST=3.139.139.67
SSH_PORT=22
SSH_USER=ubuntu
SSH_KEY_PATH=bastionhost-ohio.pem
COMPONENT_KEY=your-component-key
COMMIT_ID=your-commit-id
```

Set `CQM_INTEGRATION=1` only when you want reporters to publish (legacy JS reporters under `reporters/`; pytest uses **`automation/frontend_python/`** — see **`integrations/cqm/backends.py`** and **`CQM_USE_STUB` / `CQM_BACKEND_MODULE`** there).

### TestRail / CQM helpers (Python CLI)

From **`automation/frontend_python/`** you can run **`tools/testrail_import.py`** and **`tools/testrail_create_run.py`** (same `caseMapping.json` / `runContext.json` as the npm scripts). Root **`pytest`** loads TestRail + CQM plugins from that package when present.

## IntelliJ / Execution

Use a **Python** interpreter for UI tests (`tests/`). Use **Node.js** for `npm run testrail:*` and any tooling that still reads `config/env.js`.
