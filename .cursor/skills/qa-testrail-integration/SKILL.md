---
name: qa-testrail-integration
description: >-
  Scaffold or wire TestRail integration under automation/integration/testrail/
  (Step E publish + Step H automation runs). Layer-neutral via
  post_run_integrations.py. Use when enabling TestRail from scratch, wiring a
  new stack's post-run exporter, or extending publish/run code. For operating
  publish on existing code use qa-testrail-publish instead.
---

# qa-testrail-integration — skill entry point

Canonical agent: **`.cursor/agents/testrail-integration.md`**

When invoked to **scaffold** or **wire** TestRail code, read the agent file and follow its **Scaffold from scratch** checklist.

## Scope split

| Agent / skill | Role |
|---------------|------|
| **`qa-testrail-publish`** | **Operate** Step E — run `publish_manual_cases.py` on existing integration |
| **`testrail-integration`** | **Generate / extend** `automation/integration/testrail/` + layer hooks when missing |
| **`qa-testrail-cqm-sync`** | Offline TC-ID sync only (no TestRail API) |

## Quick triggers for scaffold

- "enable TestRail integration from scratch"
- "scaffold automation/integration/testrail"
- "wire TestRail Step H for Vitest/Playwright"
- integration folder missing on greenfield adopt

## One-line post-run (after wiring)

```bash
python3 automation/integration/post_run_integrations.py \
  --results automation/reports/automation-run-results.json
```

See **`automation/integration/testrail/README.md`**.
