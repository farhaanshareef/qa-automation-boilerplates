# Rules index (legacy mirror)

> **Canonical location:** The authoritative, agent-loaded rules live under **`.cursor/rules/*.rules.mdc`**. This `rules/` folder is a partial legacy mirror — only **`automation.rules`** and **`execution.rules`** physically exist here today. For every other rule cited as `rules/<name>.rules`, read the matching **`.cursor/rules/<name>.rules.mdc`**.

Normative contract for the QA Automation Agent: **`AGENTS.md`** → rule index and Kit prerequisites (`templates/` → **`documents/input/`**, then **`documents/output/`** + **`testcases/`** + **`automation/`** + skills). For the full pipeline (cases → automation → execute → reports), see **`../prompts/00-complete-qa-pipeline.md`**. Other prompts: **`../prompts/README.md`**.

## Files physically present in this folder

| File | Purpose | Canonical equivalent |
|------|---------|----------------------|
| `automation.rules` | Kit prerequisites + test-case → automation workflow; **start-from-scratch** intake; defers layering/stability to `.cursor/rules/automation-architecture.rules.mdc` | **`.cursor/rules/automation.rules.mdc`** |
| `execution.rules` | Parallelism, logging, run orchestration, **`documents/output/Test Plan/`** paths, **flush reports before each run**, Playwright + pytest HTML paths | **`.cursor/rules/execution.rules.mdc`** |

## Other rules — all live under `.cursor/rules/`

| Area | File |
|------|------|
| Test strategy | **`.cursor/rules/test-strategy.rules.mdc`** |
| Test case design & techniques | **`.cursor/rules/test-case-design.rules.mdc`** |
| Manual QA (test plan + manual TC) | **`.cursor/rules/manual-qa-rules/`** (`README.md` + `01`–`05` `.mdc`) |
| Universal automation architecture | **`.cursor/rules/automation-architecture.rules.mdc`** |
| API automation | **`.cursor/rules/api-automation.rules.mdc`** (authoritative — supersedes the deleted `api-testing.rules.mdc`) |
| UI / web automation | **`.cursor/rules/frontend-automation.rules.mdc`** |
| Mobile automation | **`.cursor/rules/mobile-automation.rules.mdc`** |
| Reporting (totals, expected vs actual, evidence) | **`.cursor/rules/reporting.rules.mdc`** |
| Bug reporting | **`.cursor/rules/bug-reporting.rules.mdc`** |
| Metrics | **`.cursor/rules/metrics.rules.mdc`** |
| Secrets & credentials (`.env` policy, always-on) | **`.cursor/rules/secrets-and-env.rules.mdc`** |

## Prompts (invocations)

| File | Purpose |
|------|---------|
| **`../PROMPT.md`** (repo root) | Copy-paste blocks — spec → cases, cases → automation, full pipeline, one-liners |
| **`.cursor/rules/TESTCASE_FROM_SPEC.prompt.md`** | Detailed-level test cases from a spec (API contracts, UI steps/selectors, matrices, traceability) |
| **`.cursor/rules/TESTCASE_TO_AUTOMATION.prompt.md`** | Implement automation from test cases |

## Notes

- `api-testing.rules.mdc` was a pre-kit subset of `api-automation.rules.mdc` and has been **removed**. Use `.cursor/rules/api-automation.rules.mdc` for API coverage, assertions, and negative scenarios.
- If future tooling needs physical `rules/<name>.rules` copies (for non-Cursor consumers), sync them from `.cursor/rules/*.rules.mdc` — never the other way around.
