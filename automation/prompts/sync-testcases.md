# Prompt — Sync test cases with `testcases.md` across all 3 frameworks

> Paste this into Claude Code or Cursor (with full repo access) from the
> `automation/` workspace root. The agent reads it top-to-bottom and executes
> the algorithm. Stop-and-ask pauses are explicit.

---

## Your job

You are operating inside the `automation/` hybrid framework. For every test
that exists in code, ensure:

1. The test's title literal contains a **unique, well-formed automation ID**
   matching its framework's prefix (e.g. `TC-REQRES-NNN`, `WEB-MOD-NNN`,
   `TC-MOBILE-NNN`).
2. The framework's `testcases.md` has a **fully-formed block** for that ID,
   matching the surrounding format exactly.
3. After your edits, `npm run testrail:import` produces zero `WARN` /
   `FAILED` lines for any framework and `caseMapping.json` gains an entry for
   every new ID.

You never delete anything, never rename anything, never invent IDs that
collide with existing ones. When uncertain about module inference or
test-step derivation, you stop and ask.

---

## Context — read these first

- `automation/README.md` — high-level pipeline (import → create-run → execute → publish).
- `automation/integration/frameworks.json` — authoritative source for each
  framework's `id`, `root`, `tcIdPrefix`, `tcIdRegex`, `testsDir`,
  `testFilePattern`, `testCasesFile`, and `testRailMarkdownFormat`.
- `automation/integration/testrail/mdParser.cjs` — the parser the importer
  uses. Both supported formats (`key-value`, `header-block`) are documented
  in its header comment. Re-read it before generating any new block — your
  output must round-trip through it cleanly.

### Framework quick-reference

| ID | Path (`root`) | Runner | ID prefix | testcases.md path | md format | Test title pattern |
|---|---|---|---|---|---|---|
| `backend` | `backend/` | Vitest | `TC-REQRES-` | `backend/testcases.md` | `key-value` | `'TC-REQRES-NNN — <title>'` inside `test()` |
| `orangehrm` | `frontend/` | Playwright | `WEB-<MODULE>-` | `frontend/testcases.md` | `key-value` | `'WEB-MOD-NNN @smoke <title>'` inside `test()` |
| `mobile` | `mobile/` | WDIO + Mocha | `TC-MOBILE-` | `mobile/testrail/testcases.md` | `header-block` | `'TC-MOBILE-NNN <title>'` inside `it()` |

### Format A — `key-value` (backend, frontend)

Cases separated by `---`. Each block:

```md
## Test Case ID: <ID>
Title: <title ≤ 80 chars>
Module: <module>
Actor: <actor>
Label: Functional
Type: Functional
Priority: <High|Medium|Low>

Steps:
1. ...
2. ...

Expected Result:
<one or more sentences>

---
```

### Format B — `header-block` (mobile)

One block per `##` heading. Next `##` heading ends the previous block — no
`---` separator.

```md
## <ID> <title>
- **Section:** <section>
- **Priority:** 2
- **Type:** 1
- **References:**

**Preconditions:**
<text>

**Steps:**
1. ...

**Expected Result:**
<text>
```

### Mobile platform split

`TC-MOBILE-001`–`099` = Android (`mobile/tests/android/...`).
`TC-MOBILE-100`+ = iOS (`mobile/tests/ios/...`).
Allocate from the correct half based on the test file's path.

### Frontend module discipline

Frontend IDs are scoped per module: `WEB-LOGIN-`, `WEB-PASSWORD-`,
`WEB-ADMIN-`, `WEB-PIM-`, `WEB-BUZZ-`, etc. The module is inferred from
the directory under `frontend/tests/` and the `test.describe()` group name.
**If the module is genuinely ambiguous, stop and ask** which prefix to use
rather than coining a new one.

---

## Algorithm — execute in order, per framework

For each framework registered in `integration/frameworks.json`:

### Step 1 — Inventory (read-only)

1. Parse the framework's `testCasesFile` using the declared format. Collect
   `mdIds` = the set of IDs that already have a block.
2. Glob the framework's `testsDir` for files matching `testFilePattern`.
3. For every leaf-level test declaration (`test(...)`, `it(...)`):
   - Capture `(filePath, lineNumber, currentTitle)`.
   - Match `currentTitle` against `tcIdRegex`. If matched → `foundId`. If
     not → `foundId = null`.
4. Collect `testIds` = set of all matched IDs (across all test files).

### Step 2 — Classify gaps

| Gap | Definition | Action |
|---|---|---|
| **A** | Test has `foundId = null` | Allocate new ID → edit title → append testcases.md block |
| **B** | `foundId` exists in code but not in `mdIds` | Append testcases.md block only |
| **C** | ID in `mdIds` but not in `testIds` | **Flag only.** Recommend writing a test or running `testrail:prune`. Do not delete. |
| **D** | Same ID in two different tests | **Flag only.** Stop and ask the user which one keeps the ID. |

If no Gap A / B / D exists → framework is clean. Skip to next.

### Step 3 — Allocate IDs (Gap A only)

For each Gap A entry, compute the next free ID:

- **backend** — `TC-REQRES-NNN`, `NNN = max(existing) + 1`, zero-padded to 3.
- **mobile** — based on the test file's directory:
  - `tests/android/...` → next free in `001`–`099`.
  - `tests/ios/...` → next free in `100`+.
  - Other path → stop and ask.
- **frontend** — `WEB-<MODULE>-NNN`:
  - Infer `<MODULE>` from the directory under `frontend/tests/`, the
    `test.describe()` name, or the page being exercised.
  - `NNN = max(existing in that module) + 1`, zero-padded to 3.
  - If module is ambiguous → stop and ask.

IDs must be unique across the union of `mdIds + testIds + newly allocated`.
Do **not** recycle IDs that appear in any historical mapping. When in doubt,
allocate strictly above the current maximum.

### Step 4 — Edit test titles (Gap A only)

For each Gap A entry, modify only the test title literal:

- **backend**: prefix with `<ID> — ` (em-dash, matching neighbours).
- **frontend**: prefix with `<ID> ` then any existing `@smoke` / tags then
  the rest of the existing title text.
- **mobile**: prefix with `<ID> ` (space, no em-dash — match neighbours).

Touch nothing else in the file. No imports, no comments, no whitespace
churn. The diff for a Gap A test should be one line.

### Step 5 — Append `testcases.md` blocks (Gap A and Gap B)

For each Gap A and Gap B entry, append a new block to the framework's
`testcases.md` in the declared format, derived as follows:

| Field | How to derive |
|---|---|
| `Title:` / heading title | Concise verb-led summary of what the test asserts. ≤ 80 chars. |
| `Module:` / `**Section:**` | Use the module/section of neighbouring cases that exercise the same area. For mobile, follow the `<Platform> - <Feature>` pattern (e.g. `Android - Echo Box`). |
| `Actor:` (key-value) | Match neighbours — typically `API consumer` (backend), `Admin User` (frontend). |
| `Label:` / `Type:` (key-value) | `Functional` unless the test name says otherwise. |
| `Priority:` / `**Priority:**` | `Medium` (key-value) or `2` (header-block) unless the test name implies High/Low or `1`/`3`. |
| `Type:` (header-block) | `1` (Functional). |
| `References:` (header-block) | Leave blank if none. |
| `Preconditions:` (header-block) | Summarise any `before()` / `beforeEach()` state setup or fixture. Omit / leave blank for backend. |
| `Steps:` | Read the test body. Convert API calls, page-object calls, and assertions into natural-language imperative steps. **Be concrete** — e.g. `Send GET /api/users/2 with x-api-key from .env.`, not "Call the get user API". |
| `Expected Result:` | Read the assertions in the test body. List concrete checks — status codes, response fields, visible UI elements. |

Match the surrounding cases' tone, field set, and punctuation **exactly**.
If your generated block visually differs from neighbours, you have the
format wrong — re-check `mdParser.cjs` and the neighbouring blocks.

Append blocks in numeric order of ID.

**Before appending to a key-value testcases.md**, look at the existing file's
last 5 lines and detect the trailing-separator convention:

- If the file ends with `---\n` after the last block → append
  `\n\n## Test Case ID: <ID>\n...block...\n\n---\n`
  (every block including yours is terminated by `---`).
- If the file ends with the last block's `Expected Result:` paragraph (no
  trailing `---`) → prepend `\n\n---\n\n## Test Case ID: <ID>\n...block...`
  (use `---` only as separators between blocks, never as a terminator).

Whichever convention exists, **preserve it**. Do not switch styles.

For header-block testcases.md (mobile), `---` is never used — separate
blocks with a single blank line between the previous block's
`**Expected Result:**` paragraph and your `## <ID> <title>` heading.

### Step 6 — Verify

After all edits in a framework:

1. Re-run Step 1's inventory. Confirm `testIds == mdIds` (Gaps A and B
   resolved). Gap C/D remain only as report items.
2. Programmatically re-parse the modified `testcases.md`:

   ```bash
   node -e "console.log(require('./integration/testrail/mdParser.cjs').parseFile('<path>', '<format>').length)"
   ```

   The printed count must match the expected count (existing + appended).
3. Run a syntax check on edited test files:
   - Backend / frontend: `node --check <file>` for each touched `.js`/`.cjs`.
   - Mobile: same.

### Step 7 — Cross-framework verification

Once all three frameworks pass Step 6, run:

```bash
npm run testrail:import
```

Required output:

- Every framework reports `created=` and/or `updated=` with no `WARN` /
  `FAILED` lines.
- For each new ID allocated in Step 3, look for a `CREATED <ID> -> case <N>`
  line — its presence confirms the round-trip.

If any warnings appear, **stop and diagnose** — do not proceed to publish.
The most common causes:

- `custom_qaname is invalid option` → wrong value in framework `.env`
  (`TESTRAIL_CUSTOM_QANAME`); current TestRail template only accepts options
  `1` or `2`.
- `Test cases markdown not found` → wrong `testCasesFile` path or you
  edited the wrong file.
- A new block fails to parse → format drifted from `mdParser.cjs`
  expectations; compare your block against a neighbouring case
  byte-for-byte.

---

## Constraints (non-negotiable)

- **No destructive edits.** Never remove a block from `testcases.md`, never
  delete a test, never `mv` a file. Only append blocks and modify title
  literals.
- **No new dependencies.** No `npm install`, no new packages.
- **Preserve formatting.** Match indentation, blank-line spacing, line
  endings, and punctuation patterns of the existing file.
- **Don't touch generated artifacts.** `caseMapping.json`,
  `runContext.json`, `reports/`, `node_modules/` are out of bounds.
- **Don't commit.** Leave changes in the working tree for review.
- **Don't run tests against external systems.** `testrail:import` is the
  only side-effecting command you may invoke. Do **not** run
  `testrail:execute`, `testrail:create-run`, or `testrail:prune`.
- **Stop and ask** when:
  - A frontend test's module is ambiguous.
  - A mobile test sits outside `tests/android/` or `tests/ios/`.
  - Two existing tests already share an ID (Gap D).
  - A test body is opaque enough that you can't derive concrete steps.
- **Be idempotent.** Running this prompt twice against a clean tree must
  produce zero changes.

---

## Output — final report

After all frameworks processed, print this markdown report:

```
## Test case sync report

### Summary
- backend:    <A> tests tagged, <B> md blocks added, <C> orphan md cases flagged, <D> duplicates flagged
- frontend:   ...
- mobile:     ...

### New IDs allocated (Gap A)
- TC-REQRES-NNN  backend/tests/foo.test.js:42       "<resulting title>"
- WEB-PIM-NNN    frontend/tests/pim/...:NN          "<resulting title>"
- TC-MOBILE-NNN  mobile/tests/android/.../...:NN    "<resulting title>"

### testcases.md blocks added without ID change (Gap B)
- <ID>  <md path>

### Orphan md cases — no matching test (Gap C)
- <ID>  <md path>  — recommendation: write a test or run `testrail:prune`

### Duplicate IDs in code (Gap D)
- <ID>  <file:line>, <file:line>  — needs human decision

### Verification
- backend mdParser parse:    ✅ <N> blocks
- frontend mdParser parse:   ✅ <N> blocks
- mobile mdParser parse:     ✅ <N> blocks
- node --check on edited files: ✅
- testrail:import dry-run:   ✅ / ❌ <details>

### Next steps
- Review the diff before commit.
- If `testrail:import` was clean, run `npm run testrail:execute` (or run
  the tests via any other path — IDE, `npm test`, native runner). The
  TestRail run is created lazily by the reporter at end-of-suite, scoped
  to exactly the TC-IDs that executed in this session.
```

End of prompt.
