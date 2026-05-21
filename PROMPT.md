# Copy-paste prompts — QA Automation Agent

**Adopting the kit:** Create **`documents/input/PROJECT_CONTEXT.md`** from **`templates/PROJECT_CONTEXT_TEMPLATE.md`** and **`documents/input/SPEC-<FEATURE>.md`** from **`templates/SPEC_TEMPLATE.md`**; then use the prompts below. Details: **`AGENTS.md`** — *Kit prerequisites*.

> **Canonical rule paths:** Normative rules live under **`.cursor/rules/*.rules.mdc`**. The legacy `rules/` folder at the repo root is a partial mirror — any `rules/<name>.rules` reference in this file is shorthand for **`.cursor/rules/<name>.rules.mdc`**.

## Complete pipeline (manual → automation → execute → reports)

**Use this for a single end-to-end run** (create cases, map, code, **run tests sequentially**, **generate reports**):

| File | Purpose |
|------|---------|
| **`prompts/00-complete-qa-pipeline.md`** | **Readymade full prompt** — all phases + `automation/integration/cli/execute.cjs (run via `npm run testrail:execute`)` + `automation/reports/` + **`.cursor/rules/reporting.rules.mdc`** for how to state results |

Open that file and copy the **“Copy-paste — full instruction block”** section, then paste your spec at `INPUT:`.

**One-liner:**

```text
Execute the full QA pipeline per prompts/00-complete-qa-pipeline.md: manual test cases, TRACEABILITY.md, automation under automation/, run cd automation && python3 scripts/automation/integration/cli/execute.cjs (run via `npm run testrail:execute`), verify automation/reports/.
```

---

## Focused generation (`prompts/`)

See **`prompts/README.md`** for:

- Backend manual generation (`01`)
- Backend / API automation **scaffold + code** (pytest, `automation/backend/`) (`02`–`03`)
- Frontend manual / Playwright scaffold / code (`04`–`06`)
- Five-lens coverage (`07`)

---

## Spec-driven kit (document-first, this repo layout)

| Goal | File |
|------|------|
| Detailed cases from a **written spec** | **`.cursor/rules/TESTCASE_FROM_SPEC.prompt.md`** |
| Cases → **pytest + Playwright** in `automation/` | **`.cursor/rules/TESTCASE_TO_AUTOMATION.prompt.md`** |

Blocks for those live below (optional if you use prompt **00** only).

### Spec → detailed test cases

```
You are the Senior QA Automation Lead. Follow AGENTS.md, .cursor/rules/manual-qa-rules/README.md (test plan + manual TC), .cursor/rules/test-case-design.rules.mdc, .cursor/rules/TESTCASE_FROM_SPEC.prompt.md.

SPECIFICATION:
---
<paste spec>
---

Produce testcases/TC-<FEATURE>.md with Req matrix, API request/response detail, UI steps/selectors, boundary matrices, spec gaps.
```

### Cases → automation (`automation/`)

```
Follow .cursor/rules/TESTCASE_TO_AUTOMATION.prompt.md and .cursor/rules/automation.rules.mdc. Map TC-IDs in testcases/TRACEABILITY.md; implement under automation/api and automation/frontend. Secrets per .cursor/rules/secrets-and-env.rules.mdc.
```

### Run tests only

```bash
cd automation && python3 scripts/automation/integration/cli/execute.cjs (run via `npm run testrail:execute`)
```

Or: `cd automation/backend && python3 -m pytest tests/ -v` · `cd automation/frontend && npx playwright test --workers=1`

---

## Stack note

- Prompt **00** and **`npm run testrail:execute (see automation/integration/cli/execute.cjs)`** target this repo's **`automation/`** (Python API + Playwright TS).
- Prompts **02–03** target the kit's **pytest** API stack at **`automation/backend/`** (see **`.cursor/skills/qa-api-automation/SKILL.md`**).
- Prompts **05–06** target the kit's **Playwright TypeScript** UI stack at **`automation/frontend/`** (see **`.cursor/skills/qa-playwright-automation/SKILL.md`**). Legacy JavaScript / `frontend-automation/` / actor-folder layouts are deprecated.
