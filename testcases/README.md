# Test Cases

## Workflow: spec → cases → automation → execute → reports

**All-in-one:** use **`prompts/00-complete-qa-pipeline.md`** (manual cases, `TRACEABILITY.md`, code, **`python3 automation/scripts/run_sequential_and_report.py`**, `automation/reports/`).

Or stepwise:

1. **Generate detailed-level test cases** — `.cursor/rules/test-case-design.rules.mdc`, **`.cursor/rules/TESTCASE_FROM_SPEC.prompt.md`**
2. **Translate to automation** — `.cursor/rules/automation.rules.mdc`, `.cursor/rules/TESTCASE_TO_AUTOMATION.prompt.md`; update **`TRACEABILITY.md`**
3. **Execute sequentially** — `cd automation && python3 scripts/run_sequential_and_report.py`
4. **Reports** — `automation/reports/`

## Rules and prompts

| Artifact | Path |
|----------|------|
| **Generation prompts (backend/FE/coverage)** | **`prompts/README.md`** |
| **Quick spec-kit + one-liners** | **`prompts/README.md`** |
| Test design (fields, modules, types) | `.cursor/rules/test-case-design.rules.mdc` |
| Test strategy | `.cursor/rules/test-strategy.rules.mdc` |
| Spec → test cases prompt | `.cursor/rules/TESTCASE_FROM_SPEC.prompt.md` |
| Test cases → automation prompt | `.cursor/rules/TESTCASE_TO_AUTOMATION.prompt.md` |
| Automation standards | `.cursor/rules/automation.rules.mdc` |

## Document conventions

Specs and project context live under **`documents/input/`** (e.g. **`SPEC-<FEATURE>.md`**, **`PROJECT_CONTEXT.md`**); test plans the kit generates live under **`documents/output/`** (see **`documents/README.md`**).

Each suite file (e.g. `TC-*.md`) should include per case: Test Case ID, title, **spec reference**, **module/layer**, **test type(s)**, preconditions, steps, expected results, test data. **Also follow** **.cursor/rules/manual-qa-rules/README.md`** (global + output-review rules always; backend/frontend/mobile layers when in scope) alongside **`.cursor/rules/test-case-design.rules.mdc`**.

## This folder

- `TC-*.md` — detailed cases for the feature.
- `TRACEABILITY.md` — **Test Case ID →** automated test path / node (and manual-only notes).
