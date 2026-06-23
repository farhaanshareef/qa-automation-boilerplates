# Cursor Agents

This directory contains all Cursor agent definitions for the QA Automation Kit. Each agent is scoped to a specific **layer** (API, Frontend, Mobile) and **language/stack**, with clear hand-off routing so agents never overlap.

## Pipeline workflow (Steps A→H)

```
A Spec → B Plan → C Cases → D Five-Lens → E TestRail publish → F Automate → G Execute → H TestRail run + CQM
```

| Step | Doc |
|------|-----|
| API | [`api-pipeline-workflow.md`](api-pipeline-workflow.md) |
| Frontend | [`frontend-pipeline-workflow.md`](frontend-pipeline-workflow.md) |
| Mobile | [`mobile-pipeline-workflow.md`](mobile-pipeline-workflow.md) |

Layer agents own **B→F** (delegating to skills); **G→H** = run + `post_run_integrations.py` when `TESTRAIL_INTEGRATION=1` / `CQM_INTEGRATION=1`.

**SonarCloud at authoring:** Every **automation authoring** agent (`api-automation-*`, `frontend-automation*`, `mobile-automation*`) includes a **SonarCloud compliance (mandatory at authoring)** section — apply **`.cursor/rules/sonar-cloud.rules.mdc`** in the same change as new tests, not only after CI fails. Post-merge remediation → **`.cursor/skills/sonar-cloud-skill/SKILL.md`**.

## Session start (all agents)

**On first invoke**, unless the user already @-mentioned a spec or pasted requirements in the same message:

1. **Greet** — one sentence describing what this agent does.
2. **Ask for prerequisites** — at minimum the **spec / requirements document** required for that agent's phase.
3. **Stop and wait** — no file writes, no test runs, no pipeline steps until intake is confirmed.

Each agent file defines its own greeting line and prerequisite checklist under **`## Session start`**. Skip only when spec/requirements are already supplied in the opening message.

| Agent | One-liner greeting (summary) | Required prerequisite |
|-------|------------------------------|---------------------|
| `qa-pipeline-orchestrator` | Full spec → plan → cases → automation pipeline | Spec + project context |
| `test-plan-strategy` | Project and feature test plans with TC-ID traceability | Spec / requirements doc |
| `manual-testcase-authoring` | Detailed manual TCs from spec | Spec / requirements doc |
| `manual-testcase-coverage-review` | Five-Lens review before TestRail/automation | Spec + `testcases/TC-*.md` |
| `qa-testrail-publish` | Publish cases to TestRail (Step E operator) | TC file + approved coverage review + integration folder exists |
| `testrail-integration` | Scaffold/wire TestRail integration from scratch | User enables TestRail or greenfield adopt |
| `cqm-integration` | Scaffold/wire CQM MySQL stats insert | User enables CQM or `@db/` reference |
| `api-automation-python` | pytest API tests — **after** plan, cases, review, user confirms automation | Spec first; full pipeline **A→H** with user gates |
| `frontend-automation` | Playwright TypeScript UI tests under `automation/frontend/` | Spec + manual cases (or offer authoring) |
| `mobile-automation-js` | WebdriverIO + Appium mobile tests under `automation/mobile-js/` | Spec + manual cases; full pipeline **A→H** per `mobile-pipeline-workflow.md` |

## API Automation Agents

**Canonical pipeline (Steps A→H):** **`.cursor/agents/api-pipeline-workflow.md`** — test plan → manual cases → Five-Lens review → TestRail (optional) → automation → execute → post-run integrations (TestRail + CQM via `post_run_integrations.py`).

| Agent | Language/Stack | Folder | Pipeline role |
|---|---|---|---|
| `cqm-integration` | Python / MySQL | `automation/integration/cqm/` | Scaffold CQM from **`db/`** · wire Step **H** for any layer |
| `testrail-integration` | Python / TestRail API | `automation/integration/testrail/` | Scaffold TestRail Step **E** + **H** from scratch |
| `qa-testrail-publish` | — | — | **Operate** Step **E** publish CLI (integration must exist) |
| `api-automation-python` | Python / pytest / requests | `automation/api/` | **B→F** author · **G→H** execute + integrations (pytest hook) |
| `api-automation-ts` | TypeScript / Vitest / axios / Zod | `automation/api-ts/` | **B→F** author · **G** Vitest · **H** via `post_run_integrations.py` |
| `api-automation-js` | JS/TS (legacy) / Vitest or Jest / nock | `automation/api-js/` | **B→F** author · **G** via `api-automation-js-execution` · **H** via `post_run_integrations.py` |
| `api-automation-java` | Java / TestNG / REST Assured | `automation/api-java/` | **B→F** author · **G** Maven/Surefire · **H** via `post_run_integrations.py` |
| `api-automation-execution` | Python pytest runner | `automation/api/` | **G→H** (pytest hook auto-posts integrations) |
| `api-automation-js-execution` | Vitest/Jest runner | `automation/api-js/` | **G→H** (export JSON + `post_run_integrations.py`) |
| `api-automation-failure-analysis` | Python triage | reports / logs | After **G** |
| `api-automation-js-failure-analysis` | JS triage | reports / logs | After **G** |
| `api-pr-review` | PR review | `automation/api/` | Validates traceability to **A→F** |

## Frontend Automation Agents

**Canonical pipeline (Steps A→H):** **`.cursor/agents/frontend-pipeline-workflow.md`** — plan → cases → Five-Lens → TestRail → automate → execute → integrations.

| Agent | Language/Stack | Folder | Pipeline role |
|---|---|---|---|
| `frontend-automation-js` | JavaScript / Playwright | `automation/frontend/` (FE-Boilerplate) | **B→F** author · **G→H** via `npm run testrail:execute` + reporters |
| `frontend-automation` | TypeScript Playwright (kit default) | `automation/frontend/` | **B→F** author · **G→H** (add export script per layer) |
| `frontend-automation-ts` | TypeScript / Playwright (dedicated) | `automation/frontend-ts/` | **B→F** author |
| `frontend-automation-python` | Python / pytest-playwright | `automation/frontend-python/` | **B→F** author |
| `frontend-automation-java` | Java / Selenium + TestNG | `automation/frontend-java/` | **B→F** author |

## Mobile Automation Agents

**Canonical pipeline (Steps A→H):** **`.cursor/agents/mobile-pipeline-workflow.md`** — plan → cases → Five-Lens → TestRail → automate → execute → integrations.

| Agent | Language/Stack | Folder | Pipeline role |
|---|---|---|---|
| `mobile-automation-js` | JavaScript / WebdriverIO | `automation/mobile-js/` | **B→F** author · **G→H** via `npm run test:integrations` |
| `mobile-automation` | Python / Appium (kit default) | `automation/mobile/` | **B→F** author · **G→H** pytest hook or export + `post_run_integrations.py` |
| `mobile-automation-ts` | TypeScript / WebdriverIO | `automation/mobile-ts/` | **B→F** author · **G→H** (add export script per layer) |
| `mobile-automation-python` | Python / Appium (dedicated) | `automation/mobile-python/` | **B→F** author |
| `mobile-automation-java` | Java / Appium + TestNG | `automation/mobile-java/` | **B→F** author |

## Hybrid Integration Sync (file-level, offline)

| Agent | What it does | When to invoke |
|---|---|---|
| `qa-testrail-cqm-sync` | Audits every leaf test for a TC ID; allocates next-available IDs from `testcases/TC-<FEATURE>.md`; edits test function names / docstrings / titles in place; appends detailed-case entries to `testcases/TC-<FEATURE>.md`; refreshes `testcases/TRACEABILITY.md`; verifies offline (`python -m py_compile` / `npx tsc --noEmit` / `node --check`). Multi-language (Python, TS, JS). **No network calls. No test execution.** | Automatically called as Step 4b of the `qa-pipeline-orchestrator` pipeline. Can be invoked standalone to audit untagged tests. |
| `qa-testrail-publish` | Publishes manual cases from `testcases/TC-<FEATURE>.md` or **`--folder testcases/`** to TestRail under a **User story ID** root section (create or reuse); writes **TestRail ID** back into TC files, `testrail_map.json`, and `TRACEABILITY.md`. **Requires** Five-Lens coverage review report before live publish. | After coverage review approves publish and user confirms; or user runs `publish_manual_cases.py` after review. |
| `manual-testcase-coverage-review` | Five-Lens coverage review; writes `documents/output/Manual TC Coverage Review/REVIEW_<FEATURE>_FIVE_LENS.md` with TestRail publish gate; presents coverage % + recommended cases (append/skip) then TestRail (publish/skip). | **Auto** after manual authoring; before TestRail publish. |
