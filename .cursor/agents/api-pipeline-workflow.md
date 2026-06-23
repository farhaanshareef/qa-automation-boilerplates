# API pipeline workflow (canonical — all API agents)

Every **API automation agent** in this kit follows the same **upstream → automate → execute → TestRail run** sequence. Do **not** skip steps because old files exist in the repo — **regenerate or confirm** upstream artifacts first.

---

## Steps A → H

| Step | Owner | Deliverable | Blocks next step until |
|------|--------|-------------|-------------------------|
| **A — Spec intake** | User + agent | `documents/input/SPEC-<FEATURE>.md` confirmed | always |
| **B — Test plan** | **`test-plan-strategy`** | `documents/output/Test Plan/TEST_PLAN_<FEATURE>.md` (+ `PROJECT_TEST_PLAN.md` if missing) | file exists |
| **C — Manual cases** | **`manual-testcase-authoring`** | `testcases/TC-<FEATURE>.md` + `testcases/TRACEABILITY.md` | file exists |
| **D — Five-Lens review** | **`manual-testcase-coverage-review`** | `documents/output/Manual TC Coverage Review/REVIEW_<FEATURE>_FIVE_LENS.md` with **TestRail publish allowed \| Yes** (or waived) | report exists |
| **E — TestRail publish (user choice)** | **`qa-testrail-publish`** if user says yes | TestRail IDs in TC file + `testcases/testrail_map.json` | user answered publish or skip |
| **F — Automation (user choice)** | Layer agent (`api-automation-python` / `-ts` / `-js` / `-java`) | Code under the layer folder | user confirms *convert to automation* / *yes automate* |
| **G — Execute** | **`api-automation-execution`** or **`api-automation-js-execution`** (or layer agent) | HTML + JUnit (or Vitest/Jest) reports under `automation/reports/` | run completes |
| **H — Post-run integrations** | **`automation/integration/post_run_integrations.py`** | TestRail run URL +/or CQM `automation_run_id` in log | `TESTRAIL_INTEGRATION=1` and/or `CQM_INTEGRATION=1` |

**Spec + "go ahead" alone is NOT enough** — that confirms step **A** only. Run **B→H** in order with user gates.

---

## User gates (ask once each, then wait)

1. **After D** — Recommended append list: **Append** or **Skip** (`manual-testcase-coverage-review` skill).
2. **After append resolved** — **Publish to TestRail now** or **Skip TestRail**.
3. **After review gate** — **Convert these cases to automation?** **Yes** / **No**. On **No**, stop — do not write tests under `automation/`.
4. **Before G** — **Run mode:** live HTTP vs mock (`USE_MOCK=1` / nock / MSW / WireMock).
5. **After G** — If **`TESTRAIL_INTEGRATION=1`** and/or **`CQM_INTEGRATION=1`**: post-run integrations fire automatically (pytest) or via `post_run_integrations.py` (other stacks).

---

## Stale artifact rule

If `automation/<layer>/tests/*` exists but **`testcases/TC-<FEATURE>.md`** or the **Five-Lens report** is missing, treat automation as **invalid** — do not run or extend it. Regenerate upstream artifacts or delete stale automation first.

---

## Step H — Post-run integrations (TestRail + CQM, any layer)

**Owner:** `automation/integration/post_run_integrations.py`  
**TestRail:** `automation/integration/testrail/` · **CQM:** `automation/integration/cqm/`

**Pytest adapter:** `automation/api/utils/integration_hooks.py` — auto-fires on session finish when loaded via `conftest.py`.

**Flags (independent):**

| Flag | Effect |
|------|--------|
| `TESTRAIL_INTEGRATION=1` | Create TestRail run for mapped TC-IDs |
| `CQM_INTEGRATION=1` | Insert `automation_run` + `test_case_execution` rows in CQM MySQL |

**Prerequisites:** TestRail → Step **E** + `testrail_map.json` + TestRail credentials. CQM → `CQM_DB_*` + optional `CQM_RUN_*` metadata (see `automation/integration/cqm/.env.example`).

**When:** After automation execute completes (any exit code — pass or fail).

### How each stack triggers Step H

| Layer | Trigger |
|-------|---------|
| **Python pytest** (`automation/api/`, optional `automation/mobile/`) | `integration_hooks.py` in `conftest.py` — automatic |
| **Vitest / Jest / Playwright / Appium / Java / orchestrator** | Write `automation-run-results.json` → `post_run_integrations.py` |

**Unified CLI** (all non-pytest stacks):

```bash
python3 automation/integration/post_run_integrations.py \
  --results automation/reports/automation-run-results.json
```

CQM-only: `automation/integration/cqm/post_automation_stats.py --results …`

### Integration scaffold from scratch

#### TestRail

**Owner agent:** **`testrail-integration`** · skill **`qa-testrail-integration`**.

**When any agent must generate TestRail integration code:**

1. `automation/integration/testrail/` is absent or missing `publish_manual_cases.py` / `create_automation_run.py`.
2. User enables **`TESTRAIL_INTEGRATION=1`** or asks to publish cases but no integration exists.
3. A **new stack** needs post-run JSON export + `post_run_integrations.py`.

**Agent must:** follow **`testrail-integration.md`** checklist (client, settings, parse TC markdown, coverage gate, publish CLI, create_automation_run, tc_id, pytest/JS wiring). **`qa-testrail-publish`** only **operates** Step E once code exists.

Do **not** embed TestRail API calls inside layer test folders.

#### CQM

**Owner agent:** **`cqm-integration`** (`.cursor/agents/cqm-integration.md`) · skill **`qa-cqm-integration`**.

**When any layer agent must generate CQM code:**

1. User wants **`CQM_INTEGRATION=1`** but `automation/integration/cqm/` is absent or incomplete.
2. A **new stack** (Playwright, Appium, Java, api-ts) has no post-run JSON exporter yet.

**Agent must:**

1. Read reference **`db/`** at repo root (`db_manager.py` table/column semantics).
2. Scaffold **`automation/integration/cqm/`** per **`cqm-integration.md`** checklist (`.env` accessors, not `config.ini`).
3. Ensure **`post_run_integrations.py`** exists and calls CQM when `CQM_INTEGRATION=1`.
4. Wire the active layer:
   - **pytest** → `integration_hooks.py` + `conftest.py`
   - **Vitest/api-js** → `export-run-results.mjs` + `post-integrations-run.mjs`
   - **other** → create a results exporter → `post_run_integrations.py`
5. Add **`CQM_*`** keys to the layer's **`.env.example`** (never commit real `.env`).
6. Verify: `python3 -m pip install -r automation/integration/cqm/requirements.txt` + one dry execute with flags on.

Do **not** embed MySQL logic inside layer test folders — all DB code lives under **`automation/integration/cqm/`**.

JSON shape:

```json
{
  "results": [
    { "tc_id": "TC-REQRES-CRUD-001", "outcome": "passed", "nodeid": "tests/foo.py::test_bar" },
    { "tc_id": "TC-REQRES-CRUD-002", "outcome": "failed", "failure_message": "AssertionError: …" }
  ]
}
```

Each agent/runner is responsible for extracting **TC-ID** from test titles or docstrings and mapping outcomes to `"passed"` / `"failed"`. Shared helpers: `automation/integration/testrail/tc_id.py`.

---

## Layer folders

| Agent | Folder |
|-------|--------|
| `api-automation-python` | `automation/api/` |
| `api-automation-ts` | `automation/api-ts/` |
| `api-automation-js` | `automation/api-js/` |
| `api-automation-java` | `automation/api-java/` |

---

## Full lifecycle in one chat

Hand off to **`qa-pipeline-orchestrator`** when the user wants one agent to coordinate all phases. Otherwise the **layer authoring agent** owns **B→F** (delegating to subagents/skills) and **execution agents** own **G** (+ **H** reporting for Python).
