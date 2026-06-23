---
name: qa-cqm-integration
description: >-
  Scaffold or wire CQM MySQL automation-stats integration under
  automation/integration/cqm/. Inserts automation_run + test_case_execution
  after each execute when CQM_INTEGRATION=1. Layer-neutral via
  post_run_integrations.py. Use when enabling CQM from scratch, wiring a new
  stack's post-run exporter, or extending db/ reference code into the kit.
---

# qa-cqm-integration — skill entry point

Canonical agent: **`.cursor/agents/cqm-integration.md`**

When invoked, read the agent file and follow its **Scaffold from scratch** checklist verbatim.

## Quick trigger phrases

- "enable CQM"
- "insert automation stats to database"
- "scaffold CQM integration"
- "wire CQM post-run"
- `@db/` reference → move to `automation/integration/cqm/`

## Not this skill

- **`qa-testrail-cqm-sync`** — file-level TC-ID sync only (no DB, no network)

## One-line run (after wiring)

```bash
python3 automation/integration/post_run_integrations.py \
  --results automation/reports/automation-run-results.json
```

See **`automation/integration/cqm/README.md`**.
