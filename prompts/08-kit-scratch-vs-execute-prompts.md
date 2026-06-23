# Kit usage — scratch pipeline vs execute-only

Two **copy-paste** prompts for this QA Lead Kit. Full contract: **`.cursor/rules/qa-automation-agent.mdc`**, **`prompts/00-complete-qa-pipeline.md`**, **`.cursor/rules/reporting.rules.mdc`**.

---

## 1) Start from scratch (intake → test plan → manual cases → traceability → automation → run + report)

Use when **`documents/input/`** has (or you will add) **project context** and **`SPEC*.md`**, and you want the agent to **read intake** and **produce** everything through execution.

### Full prompt

```text
Start the QA Lead Kit from scratch for this repo.

Intake (read only from documents/input/): PROJECT_CONTEXT.md or PROJECT_CONTEX.md first, then all SPEC*.md that apply (e.g. SPEC_CONTACT-US.md for Contact Us).

Then execute the full pipeline in order: Phase 0 test plans under documents/output/Test Plan/, manual cases under testcases/ with rules/manual-qa-rules, TRACEABILITY.md, automation under automation/ per PROJECT_CONTEXT §2 and .cursor/skills (Playwright / Appium / API as applicable), then run cd automation && py -3 scripts/run_sequential_and_report.py and summarize results per .cursor/rules/reporting.rules.mdc.

Do not invent requirements; use Clarification Needed where the spec is ambiguous. Stop only if I say to stop after a phase.
```

### One-liner

```text
From scratch: read documents/input/ context + SPEC_CONTACT-US.md, then full pipeline per .cursor/rules/qa-automation-agent.mdc and prompts/00-complete-qa-pipeline.md — test plans, testcases + TRACEABILITY, automation, orchestrator run, report.
```

---

## 2) Execute only (no new plans or manual cases)

Use when **automation (and optionally manual docs) already exist**; you only want **runs + reporting** (and targeted fixes if failures occur).

### Full prompt (orchestrator)

```text
Do not regenerate test plans or manual cases. Only execute the existing automated tests and produce reports.

From automation/: run py -3 scripts/run_sequential_and_report.py (or only the layer I name). Summarize totals and any failures with expected vs actual per .cursor/rules/reporting.rules.mdc; point to automation/reports/ artifacts.
```

### Playwright-only (single suite / feature)

```text
Execute only: cd automation/frontend && npm test (or: npx playwright test tests/contact-navigation.spec.ts --workers=1). No new testcase or spec work. Summarize pass/fail and where HTML/JSON reports are.
```

---

## Notes

- **Scratch** mode follows **`.cursor/rules/qa-automation-agent.mdc`** and **`.cursor/rules/automation.rules.mdc`** for intake order when you literally say “from scratch.”
- **Execute-only** stays fast only if you explicitly forbid **Phase 0 / Phase B** authoring (as above).
- For the longest scripted variant of (1), you can still use **`prompts/00-complete-qa-pipeline.md`** and paste its full instruction block instead of the prompt above.
