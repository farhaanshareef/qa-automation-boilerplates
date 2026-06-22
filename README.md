# QA Automation Lead Kit

A **readymade Senior QA Automation Lead** for Cursor: rules, prompts, folder conventions, starter automation, and **intake templates**. The kit supports **two main workflows**: generate plans, manual cases, and automation **from scratch**, or **execute** suites that already exist.

**This boilerplate** ships a **backend API-only** reference suite under **`automation/backend/`** (Vitest + JavaScript, reqres.in). Web (Playwright), mobile (Appium), and Python pytest layers are **not** included in this repo — use the Cursor agents/skills below when you extend a project to those surfaces.

---

## Install as a Cursor plugin

The kit is packaged as a **Cursor plugin** (`qa-lead-kit`) so a whole team can pick it up with one click instead of cloning the repo.

### What you get on install

Subagents (slash commands in any Cursor chat; see `.cursor/agents/` for the full list):

| Slash command | What it does |
|---|---|
| `/qa-pipeline-orchestrator` | **End-to-end driver.** Intake → test plan → manual cases → automation → execute → report → traceability. Delegates to layer agents per `PROJECT_CONTEXT` §2. |
| `/test-plan-strategy` | Project + feature test plans under `documents/output/Test Plan/`. |
| `/manual-testcase-authoring` | Manual cases under `testcases/TC-<FEATURE>.md`. |
| `/api-automation-js` | Scaffold + write + run **Vitest/Jest** API tests (this repo: `automation/backend/`). |
| `/api-automation-python` | Scaffold + write + run **pytest** API tests (`automation/api/` when that layer exists). |
| `/api-pr-review` | Read-only API automation PR review. |
| `/frontend-automation` | Playwright UI tests (`automation/frontend/` when present). |
| `/mobile-automation` | Appium tests (`automation/mobile/` when present). |

Plus reusable **skills** under `.cursor/skills/`, always-on **rules** under `.cursor/rules/`, and prompt **commands** under `prompts/`.

### Install option A — public Cursor Marketplace *(coming soon)*

Once listed, install from **[cursor.com/marketplace](https://cursor.com/marketplace)** by searching for `qa-lead-kit`.

### Install option B — sideload from the source repo (works today)

```bash
git clone https://bitbucket.org/venturedive/qa-team-cursor-config ~/projects/qa-team-cursor-config
mkdir -p ~/.cursor/plugins/local
ln -sfn ~/projects/qa-team-cursor-config ~/.cursor/plugins/local/qa-lead-kit
```

Then in Cursor: **Cmd-Shift-P → "Developer: Reload Window"**.

Verify with `/api-automation-js` — it should reference `documents/input/PROJECT_CONTEXT.md`, `SPEC*.md`, and `automation/backend/` (or `automation/api-js/` on JS-only projects).

---

## New project — step by step (start here)

### Step 0 — Open the project in Cursor

- Open this folder in **Cursor** (reads `AGENTS.md`, `.cursorrules`, `.cursor/rules/qa-automation-agent.mdc` automatically).
- Canonical contracts: **`AGENTS.md`**, **`.cursorrules`**, **`.cursor/skills/`**, **`.cursor/rules/`**.

### Step 1 — Required inputs

| # | Input file | Source template | Required when |
|---|------------|-----------------|---------------|
| 1 | **`documents/input/PROJECT_CONTEXT.md`** | `templates/PROJECT_CONTEXT_TEMPLATE.md` | **Always** — set **§2 Primary QA automation surface** to `API` for this repo. |
| 2 | **`documents/input/SPEC-<FEATURE>.md`** | `templates/SPEC_TEMPLATE.md` | **Per feature** — filename must start with `SPEC`. |

**Secrets and base URLs:** live in **`automation/backend/.env`** (copy from **`automation/backend/.env.example`**). Required vars include `REQRES_BASE_URL`, `REQRES_API_KEY`. Never commit `.env`. See **`.cursor/rules/secrets-and-env.rules.mdc`**.

### Step 2 — Ask the agent to run the pipeline

| Goal | Prompt |
|------|--------|
| **Full lifecycle** | `prompts/00-complete-qa-pipeline.md` |
| **Cases only** | `.cursor/rules/TESTCASE_FROM_SPEC.prompt.md` |
| **Automation only** | `.cursor/rules/TESTCASE_TO_AUTOMATION.prompt.md` |
| **Run only** | `prompts/08-kit-scratch-vs-execute-prompts.md` |

Example:

```text
Follow AGENTS.md. Read documents/input/PROJECT_CONTEXT.md and documents/input/SPEC-<FEATURE>.md,
then run the full pipeline: test plans, testcases + TRACEABILITY, automation under automation/backend/, run, report.
```

### Step 3 — What the agent does (phases)

| Phase | Produces |
|-------|----------|
| **0a** | `documents/output/Test Plan/PROJECT_TEST_PLAN.md` |
| **0b** | `documents/output/Test Plan/TEST_PLAN_<FEATURE>.md` |
| **A** | Analysis + `## Clarification Needed` (no guessing) |
| **B** | `testcases/TC-<FEATURE>.md`, `testcases/TRACEABILITY.md` |
| **C** | `automation/backend/` — Vitest tests, clients/helpers, payloads, schemas |
| **D** | `automation/reports/` after orchestrator or `npm test` |
| **E** | Run summary per **`.cursor/rules/reporting.rules.mdc`** |

### Step 4 — What you get (outputs)

| Output | Location |
|--------|----------|
| Test plans | `documents/output/Test Plan/` |
| Manual cases | `testcases/TC-<FEATURE>.md` |
| Traceability | `testcases/TRACEABILITY.md` |
| **Backend automation** | `automation/backend/test-suites/`, `payloads/`, `schemas/`, `utils/` |
| Markdown run summary | `automation/reports/EXECUTION_SUMMARY.md`, `last_run.json` |
| **HTML report** (payload / response / assertions) | `automation/reports/backend-report.html` |
| JUnit | `automation/reports/backend-junit.xml` |
| Per-run logs | `automation/backend/logs/` |

### Step 5 — Verify and iterate

- Review `testcases/TC-<FEATURE>.md` and resolve `## Clarification Needed`.
- Open **`automation/reports/backend-report.html`** — each test shows **payload**, **response**, and **assertions**.
- Re-run: `cd automation/backend && npm test` or `cd automation && python3 scripts/run_sequential_and_report.py`.

### Visual flow

```text
documents/input/
  PROJECT_CONTEXT.md  ─┐
  SPEC-<FEATURE>.md  ──┼──> [Pre-flight] ──> documents/output/Test Plan/
                       │
                       ├──> [Manual]    ──>  testcases/TC-<FEATURE>.md
                       │                     testcases/TRACEABILITY.md
                       │
                       ├──> [Automation]──>  automation/backend/
                       │                     test-suites/, payloads/, schemas/
                       │
                       └──> [Execute]   ──>  automation/reports/
                                              backend-report.html
                                              backend-junit.xml
                                              EXECUTION_SUMMARY.md
```

---

## Run automation (this repo)

### Backend layer only

```bash
cd automation/backend
cp .env.example .env    # set REQRES_BASE_URL + REQRES_API_KEY
npm install
npm test                # all tests (smoke + regression)
npm run test:smoke      # smoke only (3 tests)
npm run test:regression # regression only (4 tests)
```

After any run, open **`automation/reports/backend-report.html`**.

### Full orchestrator (sequential + Markdown reports)

```bash
cd automation
python3 scripts/run_sequential_and_report.py
```

See **`automation/README.md`** and **`automation/backend/README.md`** for TestRail, CQM, and coverage commands.

---

## Repository folders (layout)

| Path | Purpose |
|------|---------|
| **`.cursor/`** | Agents, always-on rules, skills. |
| **`automation/backend/`** | **Vitest API suite** — config, endpoints, payloads, schemas, helpers, hooks, test-suites, reporters, TestRail tooling. |
| **`automation/shared/config/`** | Optional cross-suite `.env.example`. |
| **`automation/scripts/`** | `run_sequential_and_report.py` orchestrator. |
| **`automation/reports/`** | Generated: HTML, JUnit, Markdown summaries (git-ignored artifacts). |
| **`documents/input/`** | `PROJECT_CONTEXT.md`, `SPEC*.md` — you maintain. |
| **`documents/output/`** | Agent-generated test plans and reviews. |
| **`testcases/`** | `TC-*.md`, `TRACEABILITY.md`. |
| **`templates/`** | Intake and test-plan templates. |
| **`prompts/`**, **`rules/`** | Copy-paste prompts and normative rules (canonical: `.cursor/rules/*.rules.mdc`). |

**Root files:** **`AGENTS.md`** (primary contract), **`PROMPT.md`** (quick links), **`README.md`** (this file).

---

## Backend folder structure (`automation/backend/`)

```
backend/
├── .env                         # API + TestRail + CQM (git-ignored)
├── config/                      # loadEnv, settings, constants, reportPaths
├── all-endpoints/               # path constants (@endpoints)
├── payloads/                    # factories + index facade (@payloads)
├── schemas/                     # JSON Schema per module
├── helpers/                     # path builders (@helpers)
├── utils/
│   ├── http/requestHandler.js   # HTTP + evidence capture
│   ├── assertions/              # core + module assertions
│   └── evidence/testEvidence.js
├── hooks/                       # registerHooks, beforeEach, afterEach
├── test-suites/<product>/<feature>/*.test.js
├── testrail/<product>/          # testcases.md, mappingStore
├── reporters/                   # HTML, TestRail, CQM
└── scripts/                     # run-vitest, testrail:*, traceability
```

Vitest aliases: `@config`, `@endpoints`, `@payloads`, `@helpers`, `@fixtures`.

---

## Which skill / agent applies

| Surface | Agent | Skill | Code path (this repo) |
|---------|-------|-------|------------------------|
| **API (JavaScript)** | `/api-automation-js` | `qa-api-automation` | `automation/backend/` |
| Test plans + reports | `/test-plan-strategy` | `qa-test-plan-and-reporting` | `documents/output/`, `automation/reports/` |
| Manual cases | `/manual-testcase-authoring` | `qa-manual-testcase-authoring` | `testcases/` |

For **Web** or **Mobile**, add those layers in a new project and set `PROJECT_CONTEXT` §2 to `Mixed` — agents and skills exist in `.cursor/` even though this boilerplate does not ship Playwright or Appium code.

---

## End-to-end flow

```text
documents/input/PROJECT_CONTEXT.md + SPEC-<FEATURE>.md
    → Test plans (documents/output/Test Plan/)
    → testcases/TC-*.md + TRACEABILITY.md
    → automation/backend/ (Vitest, TC-ID in test title)
    → automation/reports/backend-report.html + EXECUTION_SUMMARY.md
```

---

## Copy to a new empty repo

Copy or sync:

- `AGENTS.md`, `README.md`, `.cursorrules`, `.cursor/`
- `rules/` (or rely on `.cursor/rules/` only)
- `templates/`, `documents/README.md`, `testcases/README.md`
- `automation/backend/` skeleton (or regenerate from test cases)

Do **not** copy `node_modules/`, `.env`, `automation/reports/`, or `**/logs/`.

---

## Rule index

See **`rules/README.md`** and **`.cursor/rules/README.md`**.
