# Frontend pipeline workflow (canonical — all frontend agents)

Every **frontend automation agent** in this kit follows the same **upstream → automate → execute → TestRail run → CQM** sequence. Do **not** skip steps because old files exist — **regenerate or confirm** upstream artifacts first.

---

## Steps A → H

| Step | Owner | Deliverable | Blocks next step until |
|------|--------|-------------|-------------------------|
| **A — Spec intake** | User + agent | `documents/input/SPEC-<FEATURE>.md` confirmed | always |
| **B — Test plan** | **`test-plan-strategy`** | `documents/output/Test Plan/TEST_PLAN_<FEATURE>.md` (+ `PROJECT_TEST_PLAN.md` if missing) | file exists |
| **C — Manual cases** | **`manual-testcase-authoring`** | `testcases/TC-<FEATURE>.md` + `testcases/TRACEABILITY.md` | file exists |
| **D — Five-Lens review** | **`manual-testcase-coverage-review`** | `documents/output/Manual TC Coverage Review/REVIEW_<FEATURE>_FIVE_LENS.md` with **TestRail publish allowed \| Yes** (or waived) | report exists |
| **E — TestRail publish (user choice)** | **`qa-testrail-publish`** if user says yes | TestRail IDs in TC file + `testcases/testrail_map.json` | user answered publish or skip |
| **F — Automation (user choice)** | Layer agent (`frontend-automation` / `-js` / `-ts` / `-python` / `-java`) | Code under the layer folder | user confirms *convert to automation* / *yes automate* |
| **G — Execute** | Layer agent or dedicated runner | Playwright HTML + JSON under layer `reports/` and `automation/reports/` | run completes |
| **H — Post-run integrations** | **`automation/integration/post_run_integrations.py`** | TestRail run URL +/or CQM `automation_run_id` in log | `TESTRAIL_INTEGRATION=1` and/or `CQM_INTEGRATION=1` |

**Spec + "go ahead" alone is NOT enough** — that confirms step **A** only. Run **B→H** in order with user gates unless the user explicitly requests the **full pipeline in one pass**.

---

## User gates (ask once each, then wait)

1. **After D** — Recommended append list: **Append** or **Skip** (`manual-testcase-coverage-review` skill).
2. **After append resolved** — **Publish to TestRail now** or **Skip TestRail**.
3. **After review gate** — **Convert these cases to automation?** **Yes** / **No**. On **No**, stop — do not write tests under `automation/`.
4. **Before G** — **Run mode:** headed vs headless; confirm `.env` base URL and credentials.
5. **After G** — If **`TESTRAIL_INTEGRATION=1`** and/or **`CQM_INTEGRATION=1`**: post-run integrations fire via export + `post_run_integrations.py`.

---

## Stale artifact rule

If `automation/<frontend-layer>/tests/*` exists but **`testcases/TC-<FEATURE>.md`** or the **Five-Lens report** is missing, treat automation as **invalid** — do not run or extend it. Regenerate upstream artifacts or delete stale automation first.

---

## Step H — Post-run integrations (TestRail + CQM, any layer)

**Owner:** `automation/integration/post_run_integrations.py`  
**TestRail:** `automation/integration/testrail/` · **CQM:** `automation/integration/cqm/`

**Flags (independent):**

| Flag | Effect |
|------|--------|
| `TESTRAIL_INTEGRATION=1` | Create TestRail run for mapped TC-IDs |
| `CQM_INTEGRATION=1` | Insert `automation_run` + `test_case_execution` rows in CQM MySQL |

**Prerequisites:** TestRail → Step **E** + `testrail_map.json` + TestRail credentials. CQM → `CQM_DB_*` + optional `CQM_RUN_*` metadata.

### How each frontend stack triggers Step H

| Layer | Trigger |
|-------|---------|
| **JavaScript Playwright** (`automation/frontend-js/`) | `npm run test:integrations` → export JSON + `post_run_integrations.py` |
| **TypeScript Playwright** (`automation/frontend/`, `automation/frontend-ts/`) | Same pattern — add `scripts/export-run-results.mjs` per layer |
| **Python Playwright** (`automation/frontend-python/`) | pytest JSON export → `post_run_integrations.py` |
| **Java Selenium** (`automation/frontend-java/`) | Surefire/JUnit export → `post_run_integrations.py` |

**Unified CLI:**

```bash
python3 automation/integration/post_run_integrations.py \
  --results automation/reports/automation-run-results.json
```

### Integration scaffold from scratch

#### TestRail

**Owner agent:** **`testrail-integration`** · skill **`qa-testrail-integration`**.

Do **not** embed TestRail API calls inside layer test folders.

#### CQM

**Owner agent:** **`cqm-integration`** · skill **`qa-cqm-integration`**.

Wire each new frontend stack with a Playwright/Selenium JSON exporter → `post_run_integrations.py`.

JSON shape (same as API):

```json
{
  "results": [
    { "tc_id": "TC-WEB-LOGIN-001", "outcome": "passed", "nodeid": "tests/orangehrm/login.spec.js" }
  ]
}
```

Extract **TC-ID** from Playwright test titles (`TC-WEB-*` prefix). Shared helper: `automation/integration/testrail/tc_id.py`.

---

## Layer folders

| Agent | Folder |
|-------|--------|
| `frontend-automation` (default TS) | `automation/frontend/` |
| `frontend-automation-js` | `automation/frontend-js/` |
| `frontend-automation-ts` | `automation/frontend-ts/` |
| `frontend-automation-python` | `automation/frontend-python/` |
| `frontend-automation-java` | `automation/frontend-java/` |

---

## Full lifecycle in one chat

Hand off to **`qa-pipeline-orchestrator`** when the user wants one agent to coordinate all phases. Otherwise the **layer authoring agent** owns **B→F** (delegating to subagents/skills) and **G→H** (execute + export + integrations).
