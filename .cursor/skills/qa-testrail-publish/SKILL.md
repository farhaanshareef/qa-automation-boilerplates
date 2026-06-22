---
name: qa-testrail-publish
description: >-
  Operates Step E — publishes manual cases from testcases/TC-<FEATURE>.md to
  TestRail using automation/integration/testrail/publish_manual_cases.py.
  Creates or reuses a US-* root section, writes IDs to markdown,
  testrail_map.json, and TRACEABILITY.md. Requires existing integration code
  and Five-Lens gate. To scaffold TestRail integration from scratch use
  testrail-integration agent instead. Requires TESTRAIL_* vars in .env.
---

# qa-testrail-publish — skill entry point

Canonical agent: **`.cursor/agents/qa-testrail-publish.md`**

**Scaffold / wire integration code:** **`.cursor/agents/testrail-integration.md`** · skill **`qa-testrail-integration`**

## Scope

| Agent | When to use |
|-------|-------------|
| **`qa-testrail-publish`** | Step **E** — run publish CLI on **existing** `automation/integration/testrail/` |
| **`testrail-integration`** | Generate or extend integration folder + layer hooks **from scratch** |
| **`qa-testrail-cqm-sync`** | Offline TC-ID sync only (no TestRail API) |

## User story folder rule

- TestRail **root section name** = **User story ID** (`US-*`) from `**User story / epic:**` in the TC file header.
- Section exists → add cases there. Section missing → create it first.

## API template rule

- **API-related** cases use **`TESTRAIL_API_TEMPLATE_ID`** (confirm with team — often **5** or **6** on your instance).
- Detected when `**Surface:** API` in the file header or **`Module / Layer`** is `API`.

## Step H (after publish)

When **`TESTRAIL_INTEGRATION=1`**, post-run creates a TestRail run for executed mapped tests.

- **Pytest:** `integration_hooks.py` (automatic)
- **Other stacks:** `post_run_integrations.py --results automation/reports/automation-run-results.json`

See **`automation/integration/testrail/README.md`**.

## Commands (Step E)

```bash
python3 automation/integration/testrail/publish_manual_cases.py \
  --file testcases/TC-<FEATURE>.md --dry-run

python3 automation/integration/testrail/publish_manual_cases.py \
  --file testcases/TC-<FEATURE>.md
```

See **`automation/integration/testrail/README.md`**.
