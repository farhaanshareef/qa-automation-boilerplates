# QA Automation Lead Kit

A **readymade Senior QA Automation Lead** for Cursor: rules, prompts, folder conventions, starter automation, and **intake templates**. The kit supports **two main workflows**: generate plans, manual cases, and automation **from scratch**, or **execute** suites that already exist.

---

## Install as a Cursor plugin

The kit is packaged as a **Cursor plugin** (`qa-lead-kit`) so a whole team can pick it up with one click instead of cloning the repo.

### What you get on install

Subagents (slash commands in any Cursor chat; see `.cursor/agents/` for the full list):

| Slash command | What it does |
|---|---|
| `/qa-pipeline-orchestrator` | **End-to-end driver.** Runs the full lifecycle in fixed order: (1) intake (`PROJECT_CONTEXT` + `SPEC` / user story / SDD) → (2) test plan via `/test-plan-strategy` → (3) testcases via `/manual-testcase-authoring` → (4) automation via `/api-automation-python` or `/api-automation-js` · `/frontend-automation` · `/mobile-automation` per `§2` → (5) execute via `npm run testrail:execute (see automation/integration/cli/execute.cjs)` → (6) report → (7) **label `Automated`** in `testcases/TC-*.md` + `TRACEABILITY.md` for every TC that landed → (8) **rerun failed cases once** to classify `flaky` vs real `failed`. Delegates writing to the layer agents; never invents requirements. |
| `/test-plan-strategy` | Author + maintain the **project test plan** and **per-feature test plan / strategy** under `documents/output/Test Plan/` from `documents/input/PROJECT_CONTEXT.md` + `documents/input/SPEC*.md` (or solution-design document). Owns Phase 0; hands off to manual-case authoring + the layer automation agents. |
| `/manual-testcase-authoring` | Author + maintain detailed manual testcases under `testcases/TC-<FEATURE>.md` from a spec / user story / solution-design + the planned TC IDs in `documents/output/Test Plan/TEST_PLAN_<FEATURE>.md`. Owns Phase B; updates `testcases/TRACEABILITY.md` and hands off to the layer automation agents. |
| `/api-automation-python` | Scaffold + write + run + report **pytest** API tests under `automation/backend/` |
| `/api-automation-js` | Scaffold + write + run + report **Vitest/Jest** API tests under `automation/backend/` |
| `/api-pr-review` | Read-only PR review of an API automation diff → `documents/output/PR Review/<PR>_API_PR_REVIEW.md` |
| `/frontend-automation` | Scaffold + write + run + report Playwright UI tests under `automation/frontend/` |
| `/frontend-pr-review` | Read-only PR review of a Playwright diff → `documents/output/PR Review/<PR>_FRONTEND_PR_REVIEW.md` |
| `/mobile-automation` | Scaffold + write + run + report Appium tests under `automation/mobile/` |
| `/mobile-automation-pr-review` | Read-only PR review of an Appium diff → `documents/output/PR Review/<PR>_MOBILE_PR_REVIEW.md` |

Plus 9 reusable **skills** (`qa-playwright-automation`, `qa-api-automation`, `qa-appium-automation`, `qa-manual-testcase-authoring`, `qa-test-plan-and-reporting`, `qa-frontend-automation-pr-review`, `qa-api-automation-pr-review`, `qa-figma-user-story-review`, `sonar-cloud-skill`), the always-on QA Lead **rules** under `.cursor/rules/`, and 13 prompt **commands** invocable as `/00-complete-qa-pipeline`, `/05-frontend-automation-framework`, etc.

### Install option A — public Cursor Marketplace *(coming soon)*

Once the plugin is reviewed and listed, anyone signed into Cursor can install it from **[cursor.com/marketplace](https://cursor.com/marketplace)** by searching for `qa-lead-kit`. Required teammates are auto-installed; optional teammates click *Install*.

### Install option B — sideload from the source repo (works today)

For local development, internal-team distribution, or while you wait for the marketplace listing:

```bash
# Clone the source repo
git clone https://bitbucket.org/venturedive/qa-team-cursor-config ~/projects/qa-team-cursor-config

# Symlink it into Cursor's local plugins directory
mkdir -p ~/.cursor/plugins/local
ln -sfn ~/projects/qa-team-cursor-config ~/.cursor/plugins/local/qa-lead-kit
```

Then in Cursor: **Cmd-Shift-P → "Developer: Reload Window"**.

Verify by opening a fresh chat and typing `/` — you should see all nine subagents in the autocomplete. Smoke-test with:

```text
/frontend-automation what's the first file you'd read if I asked you to add a Playwright test for a Login feature?
```

A correctly loaded plugin will name `documents/input/PROJECT_CONTEX.md` (or `PROJECT_CONTEXT.md`), `documents/input/SPEC-LOGIN.md`, and the matching `testcases/TC-FE-LOGIN-*.md` *before* writing any code.

### Plugin contents (what the manifest ships)

The plugin manifest at `.cursor-plugin/plugin.json` declares only:

- `.cursor/agents/` — 9 subagent files
- `.cursor/rules/` — kit-wide always-on rules
- `.cursor/skills/` — 9 reusable skills
- `prompts/` — 13 prompt commands

Everything else in this repo (`automation/`, `testcases/`, `documents/`, `templates/`) is the **example workspace** the kit was built from — useful when you clone the repo to study the kit, but **not shipped** to teammates who install the plugin. Their workspaces stay clean.

---

## New project — step by step (start here)

This is the **single source of truth** for adopting the kit on a new project. It tells you exactly **what to give the agent**, **what the agent does**, and **what you get back**.

### Step 0 — Open the project in Cursor

- Open this folder in **Cursor** (the agent reads `AGENTS.md`, `.cursorrules`, and `.cursor/rules/qa-automation-agent.mdc` automatically).
- Confirm the canonical contracts are present:
  - **`AGENTS.md`** — primary behavior contract
  - **`.cursorrules`** — Cursor root hint
  - **`.cursor/rules/qa-automation-agent.mdc`** — always-on rule
  - **`.cursor/skills/`** — Playwright, Appium, API, test-plan + reporting

### Step 1 — Required inputs (you must provide these)

The agent **will not invent requirements**. It needs both files below before it writes anything.

| # | Input file | Source template | Required when |
|---|------------|-----------------|---------------|
| 1 | **`documents/input/PROJECT_CONTEXT.md`** | `templates/PROJECT_CONTEXT_TEMPLATE.md` | **Always** — once per project. Fill **§2 Primary QA automation surface** to one of `Web` / `Mobile` / `API` / `Mixed`. This routes the agent to Playwright / Appium / pytest. |
| 2 | **`documents/input/SPEC-<FEATURE>.md`** | `templates/SPEC_TEMPLATE.md` (or richer `templates/PM_SPECIFICATION_TEMPLATE.md`) | **Per feature.** Filename must start with `SPEC` so it's discovered by `SPEC*.md`. Include user stories, acceptance criteria, endpoints/screens, validation rules. |

**Optional supporting inputs** (also under `documents/input/`):

- `RISK_ASSESSMENT.md`, `TEST_STRATEGY.md`, `TEST_DATA_REQUIREMENTS.md`, `TEST_EXECUTION.md`, `ENVIRONMENTS.md`, `PREREQUISITES-<module>-<feature>.md`.

**Secrets *and* base URLs:** never put real credentials, tokens, or system-under-test base URLs in any `documents/input/` file or directly in source. Real values live in `.env` files (per layer — `automation/backend/.env`, `automation/frontend/.env`, `automation/mobile/.env`) and are read through each layer's typed accessor (`automation/backend/settings.py`, `automation/frontend/utils/env.ts`, `automation/mobile/settings.py`). Required base URLs (`E2E_BASE_URL`, `API_BASE_URL`, `APPIUM_URL`, …) **fail loud** when missing — there is no `localhost` fallback. See `.cursor/rules/secrets-and-env.rules.mdc` (§1a) and the `.env.example` shipped per layer.

### Step 2 — Ask the agent to run the pipeline

In Cursor chat, **@-mention** the two input files and use one of the prompts below:

| Goal | Prompt to use |
|------|---------------|
| **Full lifecycle** (test plans → manual cases → automation → run → report) | `prompts/00-complete-qa-pipeline.md` — copy the *Copy-paste — full instruction block* |
| **Cases only** (no automation yet) | `.cursor/rules/TESTCASE_FROM_SPEC.prompt.md` |
| **Automation only** (cases already exist) | `.cursor/rules/TESTCASE_TO_AUTOMATION.prompt.md` |
| **Run-only** (no new spec or cases) | `prompts/08-kit-scratch-vs-execute-prompts.md` → *Execute only* |

Example one-liner you can paste in chat:

```text
Follow AGENTS.md. Read documents/input/PROJECT_CONTEXT.md and documents/input/SPEC-<FEATURE>.md, then run the full pipeline per prompts/00-complete-qa-pipeline.md: test plans, testcases + TRACEABILITY, automation, orchestrator run, report.
```

### Step 3 — What the agent does (phases)

The agent executes these phases in order. Each phase has its own deliverable; you can stop after any phase.

| Phase | Action | Rules followed | Produces |
|-------|--------|----------------|----------|
| **Pre-flight** | Reads `documents/input/PROJECT_CONTEXT.md` (or `PROJECT_CONTEX.md`) and matching `SPEC*.md`. Stops if either is missing. | `AGENTS.md` *Pre-flight* | n/a |
| **0a — Project test plan** | If first run for the project, creates a project-wide plan from context only. | `.cursor/rules/manual-qa-rules/` (`01`, `05`) | `documents/output/Test Plan/PROJECT_TEST_PLAN.md` |
| **0b — Feature test plan** | Combines context + feature spec into a feature plan with scope, environments, risks, entry/exit, planned TC-IDs. | Same + layer `02`/`03`/`04` per surface | `documents/output/Test Plan/TEST_PLAN_<FEATURE>.md` |
| **A — Analysis** | Decomposes spec into modules and flows (happy / negative / boundary / integration). Logs ambiguities as `## Clarification Needed` instead of guessing. | `.cursor/rules/test-case-design.rules.mdc`, `.cursor/rules/manual-qa-rules/01-global-qa-rules.mdc` | analysis section in TC files |
| **B — Manual cases** | Writes a summary table, then detailed `TC-*.md` cases (preconditions, steps, expected results, traceability). | `.cursor/rules/manual-qa-rules/` (full set) + `.cursor/rules/test-case-design.rules.mdc` | `testcases/TC-<FEATURE>.md`, `testcases/TRACEABILITY.md` |
| **C — Automation** | Implements automated tests in the layer chosen by §2 (API → pytest, Web → Playwright TS, Mobile → Appium). Adds TC-ID to each test, extends clients/POMs/screens, no inline secrets. | `.cursor/rules/automation-architecture.rules.mdc`, `.cursor/rules/api-automation.rules.mdc` / `.cursor/rules/frontend-automation.rules.mdc` / `.cursor/rules/mobile-automation.rules.mdc`, `.cursor/rules/secrets-and-env.rules.mdc` | files under `automation/<layer>/` + updated `TRACEABILITY.md` |
| **D — Execute** | Runs the orchestrator sequentially, captures totals, writes Markdown + HTML reports. | `.cursor/rules/execution.rules.mdc` | `automation/reports/` artifacts |
| **E — Report** | Summarizes totals, and for each failure provides expected vs actual + evidence path. | `.cursor/rules/reporting.rules.mdc` | run summary in chat + `EXECUTION_SUMMARY.md` |

### Step 4 — What you get (outputs)

After the full lifecycle completes, the following artifacts will exist (or be updated):

| Output | Location | Source rule |
|--------|----------|-------------|
| Project-wide test plan | `documents/output/Test Plan/PROJECT_TEST_PLAN.md` | `.cursor/rules/manual-qa-rules/` |
| Feature test plan | `documents/output/Test Plan/TEST_PLAN_<FEATURE>.md` | `.cursor/rules/manual-qa-rules/` |
| Detailed manual cases | `testcases/TC-<FEATURE>.md` | `.cursor/rules/test-case-design.rules.mdc` + `.cursor/rules/manual-qa-rules/05-output-review-rules.mdc` |
| Traceability matrix | `testcases/TRACEABILITY.md` | `AGENTS.md` Phase B |
| Clarification log | `## Clarification Needed` sections at the end of TC files (or `documents/output/CLARIFICATION_NEEDED.md` for large intakes) | `.cursor/rules/manual-qa-rules/01-global-qa-rules.mdc` |
| API automation | `automation/backend/tests/`, `automation/backend/clients/`, `automation/backend/payloads/`, `automation/backend/schemas/` | `.cursor/rules/api-automation.rules.mdc` + `.cursor/skills/qa-api-automation/SKILL.md` |
| Web UI automation | `automation/frontend/tests/`, `automation/frontend/pages/`, `automation/frontend/locators/`, `automation/frontend/utils/` | `.cursor/rules/frontend-automation.rules.mdc` + `.cursor/skills/qa-playwright-automation/SKILL.md` |
| Mobile automation | `automation/mobile/tests/`, `automation/mobile/screens/`, `automation/mobile/gestures/` | `.cursor/rules/mobile-automation.rules.mdc` + `.cursor/skills/qa-appium-automation/SKILL.md` |
| Markdown run summary | `automation/reports/EXECUTION_SUMMARY.md` and `automation/reports/last_run.json` | `.cursor/rules/reporting.rules.mdc` |
| Playwright HTML report | `automation/reports/playwright-html/` | `.cursor/rules/execution.rules.mdc` |
| pytest HTML report | `automation/reports/pytest-api-report.html` | `.cursor/rules/execution.rules.mdc` |
| Per-run logs | `automation/<layer>/logs/` | orchestrator |

### Step 5 — Verify and iterate

- Read `documents/output/Test Plan/TEST_PLAN_<FEATURE>.md` and `testcases/TC-<FEATURE>.md` against your spec; resolve any `## Clarification Needed` items by updating the spec or replying to the agent.
- Open `automation/reports/EXECUTION_SUMMARY.md`; for any failure check the **expected vs actual** entry plus evidence (Playwright trace or pytest log path).
- Re-run only what changed: `cd automation && python3 scripts/automation/integration/cli/execute.cjs (run via `npm run testrail:execute`)` (or per-layer commands in `automation/README.md`).

### Visual flow

```text
Inputs (you provide)                      Outputs (agent produces)
─────────────────────                      ────────────────────────
documents/input/                           documents/output/Test Plan/
  PROJECT_CONTEXT.md  ─┐                     PROJECT_TEST_PLAN.md
  SPEC-<FEATURE>.md  ──┼──> [Pre-flight] ──> TEST_PLAN_<FEATURE>.md
                       │
                       ├──> [Analysis]  ──>  ## Clarification Needed
                       │
                       ├──> [Manual]    ──>  testcases/TC-<FEATURE>.md
                       │                     testcases/TRACEABILITY.md
                       │
                       ├──> [Automation]──>  automation/api | frontend | mobile/
                       │                     (pages, locators, clients, tests
                       │                      with TC-ID tags + .env.example)
                       │
                       └──> [Execute]   ──>  automation/reports/
                                              EXECUTION_SUMMARY.md
                                              last_run.json
                                              playwright-html/
                                              pytest-api-report.html
```

---

## Two ways to use this kit

### 1. New project — generate from scratch (test plan, manual cases, automation)

When you are starting fresh or adding a new feature:

1. **Copy the templates** from **`templates/`** into **`documents/input/`** (see table below). At minimum:
   - **`templates/PROJECT_CONTEXT_TEMPLATE.md`** → **`documents/input/PROJECT_CONTEXT.md`**
   - **`templates/PM_SPECIFICATION_TEMPLATE.md`** (or **`templates/SPEC_TEMPLATE.md`**) → **`documents/input/SPEC-<FEATURE>.md`**
2. Fill every placeholder; keep secrets out of the repo (see template guidance).
3. In Cursor, **@** those files or paste the spec, and ask the agent to follow **`AGENTS.md`** (pre-flight → Phase 0 test plans → manual cases → automation → traceability).

**Primary prompt (full lifecycle):** open **`prompts/00-complete-qa-pipeline.md`** and copy the **“Copy-paste — full instruction block”** section (it includes generation **and** execution + reports).

**Smaller steps (optional):** use the blocks in **`PROMPT.md`** under *Spec-driven kit* — **`rules/TESTCASE_FROM_SPEC.prompt.md`** (cases only) and **`rules/TESTCASE_TO_AUTOMATION.prompt.md`** (automation from cases). Feature-focused prompts **`prompts/01`**–**`07`** are listed in **`prompts/README.md`**.

Generated **test plans** land under **`documents/output/Test Plan/`** per **`AGENTS.md`** and **`templates/PROJECT_TEST_PLAN_TEMPLATE.md`** / **`templates/TEST_PLAN_TEMPLATE.md`**.

### 2. Existing tests — run only (no new spec)

When **`testcases/`**, **`testcases/TRACEABILITY.md`**, and **`automation/`** already exist and you only need **execution + reports**:

| What you need | Where to look |
|---------------|---------------|
| **Command you run yourself (CI / terminal)** | **`PROMPT.md`** → section **“Run tests only”** — `cd automation && python3 scripts/automation/integration/cli/execute.cjs (run via `npm run testrail:execute`)` (plus **`automation/README.md`** for install and env). |
| **One-liner to paste in chat for the agent** | Bottom of **`prompts/00-complete-qa-pipeline.md`** (*One-liner*), or ask explicitly: *Run the orchestrator in `npm run testrail:execute (see automation/integration/cli/execute.cjs)`, then verify `automation/reports/` per `rules/execution.rules` and `rules/reporting.rules`.* |
| **Run a single layer only** | **`PROMPT.md`** (*Run tests only*): e.g. `automation/api` with pytest, `automation/frontend` with Playwright — same details as **`automation/README.md`**. |

You do **not** need new files in **`documents/input/`** for execution-only runs, as long as the environment matches **`documents/input/PROJECT_CONTEXT.md`** / **`automation/integration/config/env.example`**.

---

## Repository folders (layout)

| Path | Purpose |
|------|---------|
| **`.cursor/`** | Cursor config: **`rules/`** (always-on **`qa-automation-agent.mdc`**, **`qa-manual-qa-rules-bridge.mdc`**) and **`skills/`** (Playwright, Appium, API, test-plan + reporting workflows). |
| **`automation/`** | Executable tests and tooling: **`api/`** (pytest), **`frontend/`** (Playwright TypeScript), **`mobile/`** (Appium stub), **`shared/config/`**, **`scripts/`** (e.g. sequential runner + reports), **`reports/`** (generated after runs). See **`automation/README.md`**. |
| **`documents/`** | **`input/`** — specs, **`PROJECT_CONTEXT.md`**, strategy / risk / data / execution notes you maintain. **`output/`** — agent-generated QA docs (e.g. **`Test Plan/`**). Root **`documents/README.md`**, optional roadmap **`QA_AUTOMATION_FRAMEWORK_ROADMAP.docx`**, **`export_roadmap_docx.py`**. |
| **`prompts/`** | Copy-paste prompts: **`00-complete-qa-pipeline.md`** (full pipeline), **`01`**–**`07`** for focused tasks — index in **`prompts/README.md`**. |
| **`rules/`** | Normative **`*.rules`** files, **`manual-qa-rules/`** (`.mdc` for test plans + manual TC), prompts **`TESTCASE_FROM_SPEC`**, **`TESTCASE_TO_AUTOMATION`** — index in **`rules/README.md`**. |
| **`templates/`** | Fill-in templates for **`documents/input/`** and for deriving **`documents/output/`** test plans; do not delete when copying to project repos. |
| **`testcases/`** | Manual suites **`TC-*.md`**, **`TRACEABILITY.md`**, conventions in **`testcases/README.md`**. |

**Root files (not folders):** **`AGENTS.md`** — primary agent contract; **`.cursorrules`** — Cursor root hint; **`PROMPT.md`** — quick copy-paste blocks and **run-only** commands; **`README.md`** — this overview.

---

## Prompts (copy-paste)

- `**prompts/00-complete-qa-pipeline.md**` — **full lifecycle:** manual cases → `**TRACEABILITY.md`** → automation → **run tests sequentially** → `**automation/reports/`** (via `**npm run testrail:execute (see automation/integration/cli/execute.cjs)**`).
- `**prompts/**` — focused prompts (`prompts/README.md`).
- `**PROMPT.md**` — index + one-liners + **run tests only**.

## Intake files (where to put your content)


| Template (copy & fill)                       | Save as (recommended)                                                                 |
| -------------------------------------------- | ------------------------------------------------------------------------------------- |
| `**templates/PROJECT_CONTEXT_TEMPLATE.md**`  | `**documents/input/PROJECT_CONTEXT.md**` — once per project (stack, envs, glossary, roles). Fill **§2 Primary QA automation surface** (`Web` / `Mobile` / `API` / `Mixed`) to route Playwright vs Appium vs API automation. |
| `**templates/PM_SPECIFICATION_TEMPLATE.md**` | `**documents/input/SPEC-<FEATURE>.md**` — per feature (stories, AC, flows, rules).          |
| `**templates/PROJECT_TEST_PLAN_TEMPLATE.md`** | `**documents/output/Test Plan/PROJECT_TEST_PLAN.md`** — first execution, from **`documents/input/PROJECT_CONTEXT.md`** only. |
| `**templates/TEST_PLAN_TEMPLATE.md**`       | `**documents/output/Test Plan/TEST_PLAN_<FEATURE>.md**` — when context + spec drive QA work. |
| `**templates/SPEC_TEMPLATE.md**`             | Lighter alternative: save as **`documents/input/SPEC-<FEATURE>.md`**.                                   |


The agent is instructed to **read `documents/input/PROJECT_CONTEXT.md` if it exists** and the feature spec (`**documents/input/SPEC-<FEATURE>.md`** or a path / paste you provide) **before** writing manual or automation tests (`**AGENTS.md`**, `**.cursorrules**`, `**.cursor/rules/qa-automation-agent.mdc**`).

## Quick start

1. Open this project in **Cursor**.
2. Read `**AGENTS.md`** — role, **pre-flight** intake, PM workflow (analysis → manual table → `**testcases/TC-*.md`** → automation → traceability).
3. Root `**.cursorrules**` + `**.cursor/rules/qa-automation-agent.mdc**` enforce the same contract (**always apply** on the rule file). Normative detail lives in `**.cursor/rules/*.rules.mdc**` (canonical). The legacy `**rules/**` folder is a thin pointer — see `**rules/README.md**`.
4. Copy templates → `**documents/input/PROJECT_CONTEXT.md**` and `**documents/input/SPEC-<FEATURE>.md**`, fill them in, then **@** those files in chat (or paste the spec).
5. Ask for outcomes explicitly, e.g.: *“Generate the manual summary table, `testcases/TC-<FEATURE>.md`, automation under `automation/`, and update `TRACEABILITY.md`.”* For full run + reports, use `**prompts/00-complete-qa-pipeline.md`**.
6. Ambiguous specs become `**## Clarification Needed**` — the agent does not invent requirements.

## Where automation is generated

Automation is produced under `**automation/**` after manual cases (or in the same request if you ask for both). Conventions are in `**rules/TESTCASE_TO_AUTOMATION.prompt.md**` and `**rules/automation.rules**`.


| Layer      | Where code goes                                                                             | Stack in this kit                 |
| ---------- | ------------------------------------------------------------------------------------------- | --------------------------------- |
| **API**    | `automation/backend/tests/`, extend `automation/backend/clients/`                                   | pytest + requests                 |
| **Web UI** | `automation/frontend/tests/`, `automation/frontend/pages/`, `automation/frontend/locators/` | Playwright (TypeScript)           |
| **Mobile** | `automation/mobile/tests/`, `automation/mobile/screens/`, `automation/mobile/gestures/`     | pytest + **Appium-Python-Client** |


Shared config and env hints: `**automation/integration/config/env.example`**.

## Which skill applies (stack-driven)

Project skills live in `**.cursor/skills/**`. Cursor uses each skill’s **description** to decide when it applies; you can also say explicitly *“follow the Appium skill”* or *“follow the Playwright skill”*.


| Your product emphasis   | Use this skill                                                                                                    | Automation focus       |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------- |
| **Test plan + manual TC + reporting** | `**qa-test-plan-and-reporting**` (`documents/output/Test Plan/` — **`PROJECT_TEST_PLAN.md`** then **`TEST_PLAN_<FEATURE>.md`** + `testcases/TC-*.md` per **`rules/manual-qa-rules/**`; Playwright **`playwright-html/`** + orchestrator reports) | `documents/input/`, `documents/output/`, `testcases/`, `automation/reports/` |
| **Browser / web UI**    | `**qa-playwright-automation`**                                                                                    | `automation/frontend/` |
| **Mobile (Appium)**     | `**qa-appium-automation`**                                                                                        | `automation/mobile/`   |
| **API / services only** | `**qa-api-automation**` (+ `**rules/TESTCASE_TO_AUTOMATION.prompt.md**`, `**rules/api-automation.rules**`) | `automation/backend/`      |


**Mobile-first:** In `**documents/input/PROJECT_CONTEXT.md`**, state that **mobile** is the primary surface (Android/iOS, package/activity). Ask for *“generate automation under `automation/mobile/` using Appium”* so the agent targets **screen objects + pytest** per `**qa-appium-automation`** (env: `**APPIUM_URL**`, `**RUN_APPIUM=1**`). Manual cases are still spec-driven; only the **automation layer** switches to Appium for mobile modules.

**Mixed (API + web + mobile):** Say which layers to implement in one pass, or let the spec + **`documents/input/PROJECT_CONTEXT.md`** drive all applicable folders.

## What you get


| Piece                        | Location                                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| Agent contract               | `**AGENTS.md**`                                                                                         |
| Cursor root hint             | `**.cursorrules**`                                                                                      |
| Cursor rule (always on)      | `**.cursor/rules/qa-automation-agent.mdc**`                                                             |
| Workflow skills              | `**.cursor/skills/**` (test plan + reporting, API, Playwright, Appium)                                  |
| Test & automation norms      | `**rules/*.rules**`                                                                                     |
| Generation prompts           | `**prompts/**` (`prompts/README.md`)                                                                    |
| Spec → cases / cases → code  | `**rules/TESTCASE_FROM_SPEC.prompt.md**`, `**rules/TESTCASE_TO_AUTOMATION.prompt.md**`, `**PROMPT.md**` |
| Doc & case conventions       | `**documents/README.md**`, `**testcases/README.md**`                                                    |
| Templates                    | `**templates/**` (PM spec, project context, spec/TC starters)                                           |
| Framework roadmap (optional) | `**documents/QA_AUTOMATION_FRAMEWORK_ROADMAP.docx**` (+ `documents/export_roadmap_docx.py`)             |
| Example automation           | `**automation/**` (API pytest, frontend Playwright, mobile Appium stub, sequential report script)       |


## End-to-end flow

```text
documents/input/PROJECT_CONTEXT.md (if present)
documents/input/SPEC-<FEATURE>.md (or pasted spec)
    → Analysis + Clarification Needed (no guessing)
    → Manual summary table + testcases/TC-*.md
    → testcases/TRACEABILITY.md (TC-ID ↔ automation)
    → automation/ (api | frontend | mobile | shared)
    → automation/reports/ (after automation/integration/cli/execute.cjs (run via `npm run testrail:execute`) when you run it)
```

## Run example automation

See `**automation/README.md**`: install dependencies, then run `**npm run testrail:execute**` from `**automation/**` (Playwright browsers required for UI).

## Copy to a new empty repo

Copy or keep in sync:

- `**AGENTS.md**`, `**README.md**` (edit product name)
- `**.cursorrules**`
- `**.cursor/rules/qa-automation-agent.mdc**`
- `**.cursor/skills/**` (optional but useful)
- `**rules/**` (entire folder)
- `**templates/**`
- `**documents/README.md**`, `**testcases/README.md**`
- Optionally `**automation/**` skeleton (or regenerate from test cases)

Do **not** copy `node_modules/`, `.pytest_cache/`, or `**/logs/*.log` if present.

## Rule index

See `**rules/README.md`**.