# Copy-paste prompts — API automation (Python)

**Branch:** `BE-Automation-Python` — **`automation/api/`** only (pytest).

**Adopting:** Create **`documents/input/PROJECT_CONTEXT.md`** (§2 = `API`) and **`documents/input/SPEC-<FEATURE>.md`**. Details: **`AGENTS.md`**.

## Complete pipeline

| File | Purpose |
|------|---------|
| **`prompts/00-complete-qa-pipeline.md`** | Full lifecycle + orchestrator + reports |

**One-liner:**

```text
Execute the full QA pipeline per prompts/00-complete-qa-pipeline.md: API manual cases, TRACEABILITY.md, automation under automation/api/, run cd automation && python3 scripts/run_sequential_and_report.py, verify automation/reports/.
```

## Focused prompts

See **`prompts/README.md`**:

- Backend manual generation (`01`)
- API automation scaffold + code — pytest, `automation/api/` (`02`–`03`)
- Five-lens coverage (`07`)

## Spec-driven blocks

| Goal | File |
|------|------|
| Spec → detailed API cases | **`.cursor/rules/TESTCASE_FROM_SPEC.prompt.md`** |
| Cases → pytest in `automation/api/` | **`.cursor/rules/TESTCASE_TO_AUTOMATION.prompt.md`** |

### Spec → test cases

```text
You are the Senior QA Automation Lead. Follow AGENTS.md, .cursor/rules/manual-qa-rules/README.md, .cursor/rules/test-case-design.rules.mdc, .cursor/rules/TESTCASE_FROM_SPEC.prompt.md.

SPECIFICATION:
---
<paste spec>
---

Produce testcases/TC-<FEATURE>.md with API request/response detail, boundary matrices, spec gaps. API layer only — no UI or mobile cases.
```

### Cases → automation

```text
Follow .cursor/rules/TESTCASE_TO_AUTOMATION.prompt.md and .cursor/rules/api-automation.rules.mdc. Map TC-IDs in testcases/TRACEABILITY.md; implement under automation/api/ only. Secrets per .cursor/rules/secrets-and-env.rules.mdc.
```

## Run tests only

```bash
cd automation && python3 scripts/run_sequential_and_report.py
```

Or:

```bash
cd automation/api && python3 -m pytest tests/ -v
```

Optional Mingleat suite:

```bash
cd automation/api && RUN_MINGLEAT=1 python3 -m pytest tests/mingleat/ -v
```
