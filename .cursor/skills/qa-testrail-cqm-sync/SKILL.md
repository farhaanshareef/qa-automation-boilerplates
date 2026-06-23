---
name: qa-testrail-cqm-sync
description: >-
  Apply this skill when the user asks to sync tests with the kit's test-case
  + traceability convention — allocate a TC ID for an untagged test, add an
  entry to the matching testcases/TC-<FEATURE>.md, refresh
  testcases/TRACEABILITY.md, and verify offline (markdown round-trip +
  language syntax check). 100% file-level: no pytest run, no npx playwright,
  no network. The canonical algorithm lives in
  .cursor/agents/qa-testrail-cqm-sync.md.
  Trigger words: "sync tests", "register TC ID", "allocate TC ID", "add to
  testcases", "tag a test", "after writing a test", "missing TC ID",
  "TestRail sync", "CQM sync", "traceability sync".
---

# qa-testrail-cqm-sync — Skill entry point

This skill is the **discoverable entry point** for the kit's TC-sync logic. The full instructions live in:

- **`.cursor/agents/qa-testrail-cqm-sync.md`** — canonical agent file (read this when invoked).

When this skill is invoked, follow the agent's body verbatim. Do **not** duplicate the algorithm in this file — keep the agent as the single source of truth so they never drift.

## Scope today

This kit ships manual-case authoring + automation + traceability documentation. **This skill/agent does not call TestRail or CQM APIs.** Downstream publish: TestRail → **`qa-testrail-publish`**; CQM MySQL stats → **`cqm-integration`** agent (scaffold **`automation/integration/cqm/`** from **`db/`** when missing).

## In one paragraph

Audit every leaf test in `automation/api/`, `automation/frontend/`, and `automation/mobile/`. For each test missing a TC ID in its function name / docstring / title, allocate the next available ID by reading existing IDs from the matching `testcases/TC-<FEATURE>.md`, edit the test in-place to inject the ID, append a properly-formatted detailed-case entry to the TC file, refresh the requirement→TC-ID table at the top of that file, and add a row to `testcases/TRACEABILITY.md`. Verify offline via markdown re-parse and language-specific syntax check (`python -m py_compile` / `npx tsc --noEmit` / `node --check`). Never run `pytest`, `npx playwright test`, `npx wdio run`, or any execution command. Never make network calls.

## Hard rules (don't lose these)

- **No network calls.** Reads + writes local filesystem only.
- **No destructive edits.** Never remove case entries, traceability rows, or tests.
- **One-line diff per Gap A test code change.** Touch only the function name / docstring / title literal.
- **Stop and ask** on ambiguous feature mapping, duplicate IDs, missing `testcases/TC-<FEATURE>.md`, or opaque test bodies.
- **Idempotent.** Running twice on a clean tree changes nothing.

Output: structured markdown report (see agent file for the template).
