# QA Automation Lead Kit — API (Python)

**Branch:** `BE-Automation-Python`

Reference **pytest API automation** for reqres.in and optional Mingleat dev API. This branch contains **only** `automation/api/` — no Playwright, Vitest, or Appium layers.

---

## Quick start

```bash
cd automation/api
python3 -m pip install -r requirements.txt
cp .env.example .env    # REQRES_BASE_URL, REQRES_API_KEY; optional Mingleat block
python3 -m pytest tests/ -v
```

Sequential run + reports:

```bash
cd automation && python3 scripts/run_sequential_and_report.py
```

See **`automation/README.md`** and **`automation/api/README.md`** for markers, TestRail/CQM, and env contracts.

---

## New feature — step by step

### 1. Required inputs

| Input | Template |
|-------|----------|
| **`documents/input/PROJECT_CONTEXT.md`** | `templates/PROJECT_CONTEXT_TEMPLATE.md` — set **§2 = `API`** |
| **`documents/input/SPEC-<FEATURE>.md`** | `templates/SPEC_TEMPLATE.md` |

Secrets and base URLs live in **`automation/api/.env`** only (never in `documents/input/` or source). See **`.cursor/rules/secrets-and-env.rules.mdc`**.

### 2. Ask the agent

```text
Follow AGENTS.md. Read documents/input/PROJECT_CONTEXT.md and documents/input/SPEC-<FEATURE>.md, then run the API pipeline: test plans, testcases + TRACEABILITY, automation under automation/api/, orchestrator run, report.
```

Or use **`prompts/00-complete-qa-pipeline.md`** or one-liners in **`PROMPT.md`**.

### 3. Outputs

| Deliverable | Location |
|-------------|----------|
| Test plans | `documents/output/Test Plan/` |
| Manual cases | `testcases/TC-<FEATURE>.md` |
| Traceability | `testcases/TRACEABILITY.md` |
| Automation | `automation/api/tests/`, helpers, schemas, config |
| Run reports | `automation/reports/` |

---

## Repository layout

| Path | Purpose |
|------|---------|
| **`AGENTS.md`** | Primary agent contract (API-only) |
| **`.cursorrules`** | Cursor root hint |
| **`PROMPT.md`** | Copy-paste one-liners |
| **`automation/api/`** | pytest suite |
| **`automation/scripts/`** | Sequential runner |
| **`automation/reports/`** | Generated reports |
| **`documents/input/`** | Project context + specs |
| **`testcases/`** | Manual cases + traceability |
| **`.cursor/rules/`** | Always-on rules |
| **`.cursor/skills/qa-api-automation/`** | API authoring skill |

---

## Agent routing

| Task | Use |
|------|-----|
| API tests | **`.cursor/skills/qa-api-automation/SKILL.md`** |
| Test plans + reporting | **`.cursor/skills/qa-test-plan-and-reporting/SKILL.md`** |
| Manual cases | **`.cursor/skills/qa-manual-testcase-authoring/SKILL.md`** |
| API PR review | **`.cursor/skills/qa-api-automation-pr-review/SKILL.md`** |

Subagent: **`/api-automation-python`**

---

## Flow

```text
documents/input/PROJECT_CONTEXT.md
documents/input/SPEC-<FEATURE>.md
    → Analysis + Clarification Needed
    → testcases/TC-*.md + TRACEABILITY.md
    → automation/api/
    → automation/reports/
```

---

## Run example suites

| Suite | Command |
|-------|---------|
| All | `cd automation/api && python3 -m pytest tests/ -v` |
| Reqres only | `cd automation/api && python3 -m pytest tests/reqres/ -v` |
| Mingleat (gated) | `cd automation/api && RUN_MINGLEAT=1 python3 -m pytest tests/mingleat/ -v` |

Full kit plugin docs (multi-layer) live on the main branch; this branch is intentionally **API-only**.
