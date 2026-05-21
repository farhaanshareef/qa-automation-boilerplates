---
name: qa-frontend-automation-pr-review
description: >-
  Reviews frontend / UI automation pull requests under automation/frontend/
  (Playwright TypeScript) against this kit's rules and produces a structured
  deliverable under
  documents/output/PR Review/<PR-ID>_FRONTEND_PR_REVIEW.md. Reads the PR diff
  via gh / git, opens touched files at HEAD (specs + Page Objects + locators
  + fixtures + playwright.config.ts), grades the PR across 14 dimensions
  (Locator Strategy, POM, Wait Handling, Assertions, Reusability, Hardcoded
  Data, Stability, Framework Standards, Naming, Duplication, Coverage,
  Reporting & Logging, Cleanup, Performance), emits findings with stable
  FPR-<PR>-NNN ids, Severity (Blocker / Major / Minor), Confidence
  (High / Medium / Low), and a mandatory Approval Recommendation (Approve /
  Approve with comments / Request changes / Block). Use when the user asks
  to review a Playwright PR, audit a frontend test diff, grade a UI suite
  change, validate a TC-FE-* / TC-WEB-* implementation against the spec,
  check for sleep-based waits, brittle XPath, raw locators in specs,
  hardcoded base URLs, or Sonar-mappable smells before merge.
---

# Frontend automation PR review — this repository

Authoritative contract: **`.cursor/rules/frontend-automation-pr-review.rules.mdc`** — this skill is the *how-to*. It does not redefine the rules.

**Sister skills / rules to compose with:**

- **`qa-playwright-automation`** (`.cursor/skills/qa-playwright-automation/SKILL.md`) — the *authoring* skill the PR is supposed to follow. The patterns there (locators in `locators/`, POMs in `pages/`, `.env` accessor in `utils/env.ts`, no raw locators in specs, no `sleep`) are what this review enforces.
- **`qa-api-automation-pr-review`** (`.cursor/skills/qa-api-automation-pr-review/SKILL.md`) — the API counterpart. Use both when a PR touches both layers.
- **`sonar-cloud-skill`** (`.cursor/skills/sonar-cloud-skill/SKILL.md`) — the static-analysis layer. This review surfaces the same findings *the Sonar gate would block on* (broad `catch (e)`, `console.log`, duplication, missing coverage on new POM / utils, `any`), then defers to Sonar for the actual gate.
- **`qa-test-plan-and-reporting`** (`.cursor/skills/qa-test-plan-and-reporting/SKILL.md`) — the run-evidence side. The review's *Run / Sonar Evidence* section uses the same artifact paths (`playwright-html/`, `playwright-report/`, `trace.zip`, `last_run.json`) this skill defines.
- **`.cursor/rules/frontend-automation.rules.mdc`** + **`.cursor/rules/automation-architecture.rules.mdc`** + **`.cursor/rules/secrets-and-env.rules.mdc`** + **`.cursor/rules/sonar-cloud.rules.mdc`** + **`.cursor/rules/reporting.rules.mdc`** + **`.cursor/rules/manual-qa-rules/05-output-review-rules.mdc`** + **`.cursor/rules/manual-qa-rules/03-frontend-qa-rules.mdc`** — the citable rules every finding must point at.

## When to use this skill

Invoke when the user asks any of:

- "Review this Playwright PR."
- "Grade PR #123 for UI test changes."
- "Audit this frontend automation diff before merge."
- "Check if this branch has any `waitForTimeout`, raw locators in specs, or hardcoded base URLs."
- "Does this PR have a validation case for the new login form?"
- "Is `testcases/TRACEABILITY.md` updated for the new `WEB-PIM-001`?"
- "Should we approve / block this Playwright test PR?"

If the user instead asks to **author** UI tests (not review them), hand off to **`qa-playwright-automation`**. If the user wants the actual Sonar gate state (not a kit-side opinion), defer to **`sonar-cloud-skill`** and the SonarCloud bot. If the PR also changes API tests, run **both** this skill and `qa-api-automation-pr-review` and compose the deliverables under the same `<PR-ID>` prefix.

## Inputs you must collect before starting

The review is invalid without all four (per the rule §1):

1. **PR identity** — PR number / URL, branch (head → base), author. Get via `gh pr view <number> --json number,title,headRefName,baseRefName,author,headRefOid,url,body,files`.
2. **Diff scope** — full diff of every file the PR touches, not just `*.spec.ts`. Get via `gh pr diff <number>` or `git fetch origin pull/<number>/head:pr-<number> && git diff $(git merge-base HEAD pr-<number>)...pr-<number>`. Reviewing only the spec layer when locators / POMs / fixtures / `playwright.config.ts` / `utils/env.ts` also changed produces a false-clean result.
3. **Linked spec / TC-IDs** — `documents/input/SPEC-<FEATURE>.md` for the affected screen / journey, plus the `testcases/TC-FE-*.md` / `TC-WEB-*.md` rows referenced by the PR description or commit messages. If absent, mark coverage findings `Confidence: Low` and add a Clarification Question.
4. **Active project context** — `documents/input/PROJECT_CONTEX.md` or `PROJECT_CONTEXT.md` (`AGENTS.md` precedence). Used for §2 surface (Web / Mobile / Mixed), responsive scope, and the cross-browser projects expected in `playwright.config.ts`.

If any are missing: **ask once, list which are missing, stop**. Do not synthesize a spec or guess which PR.

## Workflow

### Step 1 — Read the PR shell

Use `gh` to grab the PR metadata, file list, and diff. Do not paraphrase the PR description in the deliverable — quote it where relevant, otherwise rely on the diff.

```bash
gh pr view <PR> --json number,title,headRefName,baseRefName,author,headRefOid,url,body,files,changedFiles,additions,deletions
gh pr diff <PR>
```

Record (in memory):

- PR number, URL, head SHA, head branch → base branch
- Author, target reviewers
- File-change buckets: `automation/frontend/tests/` | `automation/frontend/pages/` | `automation/frontend/locators/` | `automation/frontend/tests/fixtures/` | `automation/frontend/utils/` | `automation/frontend/playwright.config.ts` | `automation/frontend/.env.example` | `testcases/TRACEABILITY.md` | `testcases/TC-FE-*.md` / `TC-WEB-*.md` | other
- Total LOC added / removed; flag PRs over ~500 LOC for split-PR suggestion in *Stability Suggestions* (cite split rationale, do not block on size alone)
- Browsers / projects exercised: read `playwright.config.ts` to list `projects[]` (chromium / firefox / webkit / mobile-chrome / etc.)

### Step 2 — Open every touched file at HEAD

The diff alone is not enough. For every changed file, read the current version on the PR branch using the Read tool. For each spec, **also** read:

- The Page Object(s) it imports (`automation/frontend/pages/<Screen>Page.ts`).
- The locator file(s) those Page Objects reference (`automation/frontend/locators/<module>.ts`).
- The fixture(s) it uses (`automation/frontend/tests/fixtures/baseTest.ts` and any per-feature fixture).
- `automation/frontend/utils/env.ts` if the spec touches a base URL or credential.
- `automation/frontend/playwright.config.ts` — to know what `use.trace`, `use.screenshot`, `use.video`, `use.actionTimeout`, `use.navigationTimeout` are, and which `projects` run.

Cross-references catch:

- Spec asserting a button click "worked" because the underlying POM swallows the wait failure.
- Spec inlining a base URL because `utils/env.ts` was forgotten.
- Locator file with a brittle `xpath=//div[3]/span[2]` selector reused across two Page Objects.
- `playwright.config.ts` change that flipped `use.trace: 'off'` and would silently kill failure evidence.

Record (in memory) for each spec file:

- TC-FE-* / TC-WEB-* IDs declared (in the test title or docstring)
- For each test: scenario intent, asserted observable outcomes (text / visibility / URL / state), error / empty / loading / disabled states asserted, navigation destinations asserted, parametrize ids
- For each new POM / locator / helper: type-safety (no `any`), docstring or one-line intent comment, coverage by an existing or new spec

### Step 3 — Grade against the 14 dimensions

Walk every changed file through the dimension matrix in **`frontend-automation-pr-review.rules.mdc` §4**. For each violation, build a row with:

- Stable id `FPR-<PR>-NNN` (zero-padded to three digits, increasing across the deliverable)
- **Severity** — `Blocker` (blocks merge), `Major` (must address but does not block), `Minor` (polish)
- **Confidence** — `High` (clearly violates a cited rule), `Medium` (likely violation, needs author confirmation), `Low` (depends on a clarification — log a Question too)
- **Category** — Locator Strategy / POM / Wait Handling / Assertions / Reusability / Hardcoded Data / Stability / Framework Standards / Naming / Duplication / Coverage / Reporting & Logging / Cleanup / Performance / Security / Traceability
- **File::line(s)** — exact pointer (`automation/frontend/tests/auth/login.spec.ts:42-58`)
- **Cited rule** — e.g. `secrets-and-env.rules §1a`, `frontend-automation.rules *Wait Handling*`, `qa-playwright-automation *Patterns in this kit*`, `sonar-cloud.rules §3 #7`
- **Expected vs Actual** — one sentence each. **Mandatory.**
- **Suggested fix** — concrete, role-addressed, references the file / accessor / locator / fixture to use. Do **not** generate the patch in the deliverable.

Apply the severity bumps the rule defines:

- Literal credential / base URL = always `Blocker` + `Block`.
- `page.waitForTimeout` / `setTimeout` / `sleep` as primary sync = `Blocker` + `Block`.
- `try / catch { /* ignore */ }` around a Playwright action = `Blocker` + `Block`.
- New spec with zero `expect(...)` = `Blocker`.
- `playwright.config.ts` change that disables trace / screenshot / video on failure = `Blocker`.
- Raw locator in a spec when a Page Object exists for that screen = `Blocker`.
- Missing validation / error-state case for a new form / data screen = `Blocker`.
- Status-only assertion (`response.ok()` without body / UI follow-up) = `Major`.
- Repeated login flow across ≥ 2 specs without a fixture = `Major`.
- `console.log(...)` left in tracked source = `Major`.
- Generic test name (`test('test 1', …)`) = `Minor`.

### Step 4 — Build the Coverage Map

For every screen / journey touched in the diff, populate a row in the *Coverage Map* (§5 of the deliverable):

| Screen / journey | Happy | Validation | Edge case | UI state changes | Navigation | Responsive | Cross-browser |
|---|---|---|---|---|---|---|---|
| Login | Covered (`tests/auth/login.spec.ts::WEB-LOGIN-001`) | **Missing** — no invalid-credentials case | **Missing** — no locked-account case | N/A — no loading state in scope | Covered (`expect(page).toHaveURL(/dashboard/)`) | N/A — §2 surface = desktop only | Covered (chromium only — Firefox / WebKit not in projects) |

Cells use `Covered (test_<name>)`, `Missing` (drives a Blocker / Major in §11 of the rule), or `N/A — <reason>` (never silent). Apply Responsive / Cross-browser only when `PROJECT_CONTEXT.md` §2 puts them in scope. If a row is entirely `Missing` the recommendation cannot be Approve.

### Step 5 — Traceability check

For each TC-FE-* / TC-WEB-* id touched in the diff:

- Is the id declared in the test title or its first-line docstring?
- Is `testcases/TRACEABILITY.md` updated **in the same PR** with the spec path + test title?
- Is the corresponding `testcases/TC-FE-*.md` / `TC-WEB-*.md` present (or a TBD row)?

Missing TRACEABILITY rows → automatic Blocker (`automation-architecture.rules` §4).

### Step 6 — Run / Sonar evidence

Try, in order, to obtain run evidence for the PR branch:

1. CI artifact links from `gh pr checks <PR>` and `gh run view <run-id> --log` for the most recent successful run.
2. Local re-run if the user opted in:
   ```bash
   cd automation/frontend && npx playwright test --reporter=list,html
   # or, full kit pipeline:
   cd automation && python3 scripts/automation/integration/cli/execute.cjs (run via `npm run testrail:execute`)
   ```
   Capture totals + any failure expected/actual + artifact paths (`automation/frontend/playwright-html/`, `automation/frontend/playwright-report/`, `automation/reports/last_run.json`, `trace.zip`, `screenshot.png`, `video.webm`) per `reporting.rules`.
3. Sonar quality-gate state if the integration is wired: `gh api repos/<org>/<repo>/commits/<sha>/check-runs --jq '.check_runs[] | select(.name|test("Sonar"; "i"))'` or the SonarCloud project URL.

If none are available, write `Could not verify — <reason>` in §7 of the deliverable and lower the recommendation by one tier (Approve → Approve with comments → Request changes).

For any failure observed, the deliverable must include:

- The failing test (TC-FE-* / TC-WEB-* + name)
- **Expected vs Actual** (one sentence each)
- The `trace.zip` / screenshot / video path under `playwright-html/` or `test-results/`
- Whether the failure is traceable to the diff (Blocker for Approve) or pre-existing (note in *Clarification Needed*)

### Step 7 — Write the deliverable

Path: **`documents/output/PR Review/<PR-ID>_FRONTEND_PR_REVIEW.md`** (e.g. `PR-0123_FRONTEND_PR_REVIEW.md`). If a prior review file exists at the same path, **rename it** `<PR-ID>_FRONTEND_PR_REVIEW_<YYYY-MM-DD>.md` first.

Use the section order from rule §2 (Header → Blocking → Improvements → Stability Suggestions → Coverage Map → Traceability → Run / Sonar Evidence → **Clarification Needed (mandatory)** → Approval Recommendation).

### Step 8 — Hand back

Print a one-paragraph summary in chat with: deliverable path, counts (Blocker / Major / Minor / Clarifications), which Coverage Map rows are red, the Approval Recommendation, and a one-line rationale citing the issue IDs that drove it. Do **not** post the deliverable to the PR automatically — the user decides what to share.

## Output template

Use this skeleton verbatim (replace `<...>` placeholders):

```markdown
# Frontend Automation PR Review — PR-<NNN> "<title>"

| Item | Value |
|---|---|
| PR | https://github.com/<org>/<repo>/pull/<NNN> |
| Branch | <head-branch> → <base-branch> |
| Author | @<author> |
| Reviewer | agent (model: <model name>) |
| Date | YYYY-MM-DD |
| Commit reviewed | <head-sha> |
| Files changed | <count> (tests: <N>, pages: <N>, locators: <N>, fixtures: <N>, utils: <N>, playwright.config.ts: <Y/N>, .env.example: <Y/N>, traceability: <Y/N>) |
| Browsers / projects | chromium, (firefox), (webkit), (mobile-chrome) |
| Linked TC-FE/WEB-* | TC-FE-007, WEB-LOGIN-001, … |
| Linked SPEC | documents/input/SPEC-AUTH.md §3 |
| Project surface | Web (from PROJECT_CONTEXT §2) |

## 1. Blocking Issues

| Issue ID | Category | Severity | Confidence | File::line | Cited rule | Expected vs Actual | Suggested fix |
|---|---|---|---|---|---|---|---|
| FPR-123-001 | Hardcoded Data | Blocker | High | automation/frontend/playwright.config.ts:18 | secrets-and-env.rules §1a | **Expected:** baseURL from `baseUrl()` accessor reading `E2E_BASE_URL`. **Actual:** literal `https://opensource-demo.orangehrmlive.com` in `use.baseURL`. | Move to `automation/frontend/.env` as `E2E_BASE_URL`, expose via `automation/frontend/utils/env.ts::baseUrl()`, replace literal with `baseUrl()`. |
| FPR-123-002 | Wait Handling | Blocker | High | automation/frontend/tests/admin/edit-user.spec.ts:41 | frontend-automation.rules *Wait Handling* | **Expected:** `await expect(adminPage.userRow(name)).toBeVisible()` before click. **Actual:** `await page.waitForTimeout(2000)` as the only sync. | Replace with `await expect(adminPage.userRow(name)).toBeVisible()`. If a true network wait is needed, `await page.waitForResponse(<route>)`. |
| FPR-123-003 | Coverage | Blocker | High | automation/frontend/tests/auth/login.spec.ts | frontend-automation.rules *Test Coverage* | **Expected:** at least one validation case (invalid credentials → error message asserted). **Actual:** only `WEB-LOGIN-001` happy path. | Add `WEB-LOGIN-002 user sees error message on invalid credentials` asserting the inline error text. |

(then bullet-expand each row with the same FPR id for readers who scan instead of read tables)

## 2. Improvements

| Issue ID | Category | Severity | Confidence | File::line | Cited rule | Expected vs Actual | Suggested fix |
|---|---|---|---|---|---|---|---|
| FPR-123-010 | POM | Major | High | automation/frontend/tests/admin/edit-user.spec.ts:55 | frontend-automation.rules *Framework Standards* | **Expected:** call `adminPage.updateUsername(...)` from the POM. **Actual:** spec calls `page.locator('input[name=username]').fill(...)` directly. | Move the locator into `locators/admin.ts`, expose `updateUsername(name)` on `AdminPage`, replace the inline calls. |

## 3. Stability Suggestions

| Issue ID | Category | Severity | Confidence | File::line | Cited rule | Expected vs Actual | Suggested fix |
|---|---|---|---|---|---|---|---|
| FPR-123-020 | Naming | Minor | Medium | automation/frontend/tests/auth/login.spec.ts:6 | automation-architecture.rules §3 | **Expected:** `WEB-LOGIN-001 @smoke …` keeping the TC-ID prefix. **Actual:** `test('user can log in', …)`. | Rename to include the TC-ID; keep the `@smoke` tag for the smoke filter. |

## 4. Coverage Map

| Screen / journey | Happy | Validation | Edge case | UI state changes | Navigation | Responsive | Cross-browser |
|---|---|---|---|---|---|---|---|
| Login | Covered (WEB-LOGIN-001) | **Missing** | **Missing** — no locked / disabled account | N/A — no loading state in spec | Covered (`expect(page).toHaveURL(/dashboard/)`) | N/A — §2 = desktop | chromium only |
| Edit User | Covered (WEB-ADMIN-001) | **Missing** — no duplicate-username case | N/A | **Missing** — no "saving" disabled-state assertion | Covered (URL pattern asserted) | N/A | chromium only |

## 5. Traceability Check

| TC-FE/WEB-* | Test path | TRACEABILITY.md updated? |
|---|---|---|
| WEB-LOGIN-001 | automation/frontend/tests/auth/login.spec.ts | Yes |
| WEB-ADMIN-001 | automation/frontend/tests/admin/edit-user.spec.ts | **No — Blocker** |

## 6. Run / Sonar Evidence

- Playwright run: <Could not verify — CI run for this commit not yet available> | Verified: `automation/frontend/playwright-html/index.html` (2 passed, 0 failed, 0 flaky, 18s; chromium project).
- Failures (if any): for each — TC-ID + name, **Expected vs Actual**, trace path (`automation/frontend/test-results/<test>/trace.zip`), screenshot path, video path. Per `reporting.rules`.
- Sonar gate: <Green | Red on `console.log` in pages/EditUserPage.ts | Could not verify>.

## 7. Clarification Needed

**Missing Information**
- SPEC does not state whether locked accounts surface a generic error or a specific "locked" message.

**Ambiguities**
- WEB-LOGIN-001 description says "happy path" but the parametrize block also covers admin + employee roles — split or rename?

**Blocked or Untestable**
- Cross-browser coverage requires Firefox / WebKit projects to be added in `playwright.config.ts` first; not in this PR's scope.

**Assumptions Avoided**
- Did **not** assume the dashboard tile counts are part of the login AC; SPEC only asserts URL change.

**Clarification Questions**
1. Is the locked-account error a generic or specific message?
2. Are Firefox / WebKit projects expected in v1, or chromium only?
3. Is responsive (mobile breakpoint) in scope for the login screen?

## 8. Approval Recommendation

**Block.** PR introduces 3 Blocker issues — `FPR-123-001` (literal baseURL), `FPR-123-002` (sleep-only sync), `FPR-123-003` (no validation case). `FPR-123-001` and `FPR-123-002` fall in zero-tolerance categories (Hardcoded Data, Wait Handling), and the missing TRACEABILITY row for WEB-ADMIN-001 is also a Blocker. Resolve all Blockers + the TRACEABILITY gap, then request a re-review against the new commit SHA.
```

## Severity scoring — quick reference

| Severity | When to use | Effect on recommendation |
|---|---|---|
| **Blocker** | Cited rule explicitly forbids the pattern (literal secret / base URL, sleep-only sync, missing validation for a new form, broad `try / catch` swallowing a wait failure, raw locator in a spec when a POM exists, missing TRACEABILITY row for a new spec, trace / screenshot / video disabled). | Drives **Request changes** at minimum, **Block** if the category is Hardcoded Data / Security / Wait Handling. |
| **Major** | Materially weakens the suite but does not violate a hard rule (status-only assertion when UI state should be asserted, repeated login flow without a fixture, missing role / boundary case, brittle `:nth-child` selector that still works today, generic test name on a new spec). | More than 3 → **Request changes**. ≤ 3 with concrete fixes → **Approve with comments**. |
| **Minor** | Polish, naming, parametrize opportunity, missing type hint on a helper, redundant comment, locator name like `btn3`. | Never blocks; appears in §3 of the deliverable. |

## Confidence scoring — quick reference

| Confidence | When to use | Escalation |
|---|---|---|
| **High** | Diff clearly violates a cited rule. | Always lands in §1 / §2 with the suggested fix. |
| **Medium** | Likely violation, but the diff context (or the spec) leaves room for interpretation. | Add a Clarification Question and an "if confirmed, becomes Blocker / Major" note in *Suggested fix*. |
| **Low** | Both the diff and the spec are ambiguous. | Move to **Clarification Needed**, do not list as a finding. |

## Approval Recommendation gate — quick reference

| Outcome | Conditions (all must hold) |
|---|---|
| **Approve** | 0 Blocker, 0 Major, every TRACEABILITY row present, run evidence green (0 failed, 0 flaky on changed tests), no Sonar-mappable findings on changed files. |
| **Approve with comments** | 0 Blocker, ≤ 3 Major *with concrete fixes*, every TRACEABILITY row present, run evidence green or 1 documented flaky retry. |
| **Request changes** | Any Blocker, OR > 3 Major, OR missing TRACEABILITY row, OR run evidence missing for changed specs, OR Sonar gate red on changed files, OR any new test failed in the latest run for a reason traceable to the diff. |
| **Block** | Any Blocker in **Hardcoded Data**, **Security**, or **Wait Handling (sleep-only sync)** categories. Or new spec with zero `expect(...)`. Or `playwright.config.ts` change that disabled failure evidence. Or `try / catch { /* ignore */ }` around a Playwright action. |

## Hard "won't do"

- ❌ Will **not** start the review without all four inputs from §1 of the rule. Will ask once, list missing, stop.
- ❌ Will **not** grade the PR from the description / commit messages alone — reads the diff and opens touched files at HEAD.
- ❌ Will **not** approve a PR with any literal credential, token, API key, password, or system-under-test base URL anywhere in the diff.
- ❌ Will **not** approve a PR with `page.waitForTimeout` / `setTimeout` / `sleep` as the only synchronization on a new test.
- ❌ Will **not** approve a PR that adds specs without updating `testcases/TRACEABILITY.md` in the same change.
- ❌ Will **not** approve a PR that adds a new screen / form spec without at least one validation + one error-state case.
- ❌ Will **not** approve a PR that disables Playwright trace / screenshot / video on failure for changed specs.
- ❌ Will **not** approve a PR with `try / catch { /* ignore */ }` around a Playwright action.
- ❌ Will **not** mark *Approve* when run / Sonar evidence is missing for changed specs (uses *Approve with comments* + a `Could not verify` line in §7 instead, or *Request changes* if other gaps exist).
- ❌ Will **not** generate the fix patch inside the review file — points at the location and rule, then stops.
- ❌ Will **not** post the deliverable as the PR comment automatically — the user decides what to share.
- ❌ Will **not** embed any secret, token, signed URL, or `.env` value in the deliverable. Even when quoting a violating line, redacts the value with `<redacted>`.
- ❌ Will **not** overwrite a previous `<PR-ID>_FRONTEND_PR_REVIEW.md` — renames the old to `<PR-ID>_FRONTEND_PR_REVIEW_<YYYY-MM-DD>.md` first.
