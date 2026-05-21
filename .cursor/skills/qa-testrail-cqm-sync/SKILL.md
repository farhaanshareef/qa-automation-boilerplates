---
name: qa-testrail-cqm-sync
description: >-
  Apply this skill when the user asks to sync tests with TestRail + CQM in
  this repo's hybrid framework — allocate a TC ID for an untagged test,
  add a block to a per-framework testcases.md, ensure the mapping will
  round-trip through automation/integration/testrail/mdParser.cjs.
  100% file-level: no testrail:import, no testrail:execute, no network.
  The canonical contract lives in .cursor/agents/qa-testrail-cqm-sync.md
  and (in human-readable form) automation/prompts/sync-testcases.md.
  Trigger words: "sync tests", "register TC ID", "wire up testrail",
  "add to testcases.md", "tag a test", "after writing a test", "missing
  TC ID", "hybrid integration".
---

# qa-testrail-cqm-sync — Skill entry point

This skill is the **discoverable entry point** for the TestRail + CQM integration sync logic. The full instructions live in:

- **`.cursor/agents/qa-testrail-cqm-sync.md`** — canonical agent file (read this when invoked).
- **`automation/prompts/sync-testcases.md`** — human-readable prompt with the same algorithm.

When this skill is invoked, follow the agent's body verbatim. Do **not** duplicate the algorithm in this file — keep the agent as the single source of truth so they never drift.

## In one paragraph

Audit every leaf test in `automation/backend/`, `automation/frontend/`, and `automation/mobile/`. For each test missing a TC ID, allocate the next available per-framework ID (prefix and convention from `automation/integration/frameworks.json`), edit the test title literal to inject it, and append a properly-formatted block to that framework's `testcases.md` in its declared format. Verify offline by parsing through `automation/integration/testrail/mdParser.cjs` and running `node --check` on edited files. Never call `npm run testrail:import`, `npm run testrail:execute`, or `npm test` — the human or orchestrator runs those after reviewing the diff.

## Hard rules (don't lose these)

- **No network calls.** Reads + writes local filesystem only.
- **No destructive edits.** Never remove blocks, never delete tests.
- **One-line diff per Gap A test.** Touch only the title literal.
- **Stop and ask** on ambiguous module inference, mobile tests outside `tests/android|ios/`, duplicate IDs, or opaque test bodies.
- **Idempotent.** Running twice on a clean tree changes nothing.

Output: structured markdown report (see agent file for the template).
