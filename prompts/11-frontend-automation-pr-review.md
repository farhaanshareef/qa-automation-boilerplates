# Frontend automation PR review — copy-paste prompt

**Use this** when you want the agent to grade a frontend / UI automation pull request (Playwright TypeScript under `automation/frontend/`) against this kit's rules and emit a structured review under `documents/output/PR Review/<PR-ID>_FRONTEND_PR_REVIEW.md`.

This prompt activates:

- Skill — **`.cursor/skills/qa-frontend-automation-pr-review/SKILL.md`** (the *how-to*).
- Rule — **`.cursor/rules/frontend-automation-pr-review.rules.mdc`** (the *what / non-negotiables*).
- Authoring rules being enforced — **`.cursor/rules/frontend-automation.rules.mdc`**, **`.cursor/skills/qa-playwright-automation/SKILL.md`**.
- Architecture / secrets / quality — **`.cursor/rules/automation-architecture.rules.mdc`**, **`.cursor/rules/secrets-and-env.rules.mdc`**, **`.cursor/rules/sonar-cloud.rules.mdc`**.
- Reporting tone — **`.cursor/rules/reporting.rules.mdc`** + **`.cursor/rules/manual-qa-rules/05-output-review-rules.mdc`** (Clarification Needed) + **`.cursor/rules/manual-qa-rules/03-frontend-qa-rules.mdc`** (UI coverage shape).

The output is **upstream of merge**. Approved fixes should be re-reviewed via the same prompt against the new commit SHA — the deliverable's stable `FPR-<PR>-NNN` IDs make resolution trackable. If the same PR also touches `automation/backend/`, also run `prompts/10-api-automation-pr-review.md` and compose the deliverables under the same `<PR-ID>` prefix.

---

## Kit prerequisites (before running this prompt)

| # | Required | How |
|---|---|---|
| 1 | PR identity | PR number / URL (e.g. `https://github.com/<org>/<repo>/pull/123`), branch, author. The agent will run `gh pr view <PR>` itself. |
| 2 | Diff scope | Either the PR is open and accessible via `gh`, or paste the full diff in chat. Reviewing only `*.spec.ts` when locators / POMs / fixtures / `playwright.config.ts` / `utils/env.ts` also changed produces a false-clean result. |
| 3 | Linked spec / TC-IDs | `documents/input/SPEC-<FEATURE>.md` for the touched screen / journey, plus `testcases/TC-FE-*.md` / `TC-WEB-*.md` rows the PR claims to implement. If absent, coverage findings drop to `Confidence: Low` and you'll get a Clarification Question instead of a Blocker. |
| 4 | Project context | `documents/input/PROJECT_CONTEX.md` or `PROJECT_CONTEXT.md` (per `AGENTS.md`). Used to know the §2 surface (Web / Mobile / Mixed), responsive scope, and which cross-browser projects the *Coverage Map* should expect. |

If any are missing, the agent will ask once and stop — do **not** expect it to invent a spec or guess which PR.

---

## Prompt — paste this into Cursor chat

```text
You are the Senior QA Automation Reviewer for Frontend Automation Pull
Requests. Run the frontend (Playwright TypeScript) automation PR review
for this kit.

INPUTS (fill in before sending):
- PR number / URL:    <e.g. 123 or https://github.com/<org>/<repo>/pull/123>
- Head commit SHA:    <leave blank to take HEAD of the PR branch>
- Base branch:        <main or release/* — leave blank for the PR's stated base>
- Linked SPEC:        <documents/input/SPEC-<FEATURE>.md or path>
- Linked TC-FE/WEB:   <comma-separated TC-FE-001, WEB-LOGIN-001, … or "see PR description">
- Project context:    <documents/input/PROJECT_CONTEX.md or PROJECT_CONTEXT.md>
- Run evidence:       <CI run URL | "run locally via npm run testrail:execute (see automation/integration/cli/execute.cjs)" | "run npx playwright test --reporter=list,html" | "Could not verify">

PROCESS — follow the workflow in
.cursor/skills/qa-frontend-automation-pr-review/SKILL.md exactly:

1. Confirm all four inputs above are present. If any are missing, list which
   ones, ask once, then stop.
2. Pull PR metadata and the full diff via gh:
     gh pr view <PR> --json number,title,headRefName,baseRefName,author,
                            headRefOid,url,body,files,changedFiles,
                            additions,deletions
     gh pr diff <PR>
3. Bucket the changed files by layer (tests / pages / locators / fixtures /
   utils / playwright.config.ts / .env.example / TRACEABILITY / other) and
   list the projects[] from playwright.config.ts (chromium / firefox /
   webkit / mobile-chrome / etc.).
4. Open every touched file at HEAD (do not grade from the diff alone). For
   each spec, also read the Page Object(s) it imports, the locator file(s)
   those POMs reference, the fixture(s) it uses, automation/frontend/
   utils/env.ts (if base URLs / credentials are touched), and
   playwright.config.ts (use.trace / use.screenshot / use.video /
   use.actionTimeout / use.navigationTimeout / projects).
5. Grade each file against the 14 dimensions in
   .cursor/rules/frontend-automation-pr-review.rules.mdc §4:
     1)  Locator Strategy        — getByRole / getByTestId / getByLabel,
                                   no brittle XPath, no positional :nth-*,
                                   no raw locators in specs
     2)  Page Object Model       — POM per screen, methods user-meaningful,
                                   no page.locator(...) in specs
     3)  Wait Handling           — await expect(locator).toBe* / toHave*,
                                   waitForResponse / waitForLoadState;
                                   NO waitForTimeout / setTimeout / sleep
     4)  Assertion Coverage      — observable user outcome + error / empty /
                                   loading / disabled states + URL + state
     5)  Reusability             — fixtures in tests/fixtures/, helpers in
                                   utils/, POM methods compose them
     6)  Hardcoded Data          — credentials, base URLs, static unique
                                   payloads — all .env + utils/env.ts only
     7)  Test Stability          — no try/catch swallowing wait failures,
                                   no test.retry hiding bugs, selectors
                                   resolve uniquely (or .first() with reason)
     8)  Framework Standards     — await expect(...) on Locator, fixtures,
                                   storageState for auth, test.step for
                                   long flows, typed config not literals
     9)  Naming Standards        — TC-FE-* / WEB-<MODULE>-* in test title or
                                   docstring, verb-first POM methods,
                                   meaningful locator names
     10) Code Duplication        — < 3% on new code; extract to fixtures /
                                   POM methods / locators
     11) Test Coverage           — Happy + Validation + Edge case + UI
                                   state changes + Navigation per screen
                                   (Responsive + Cross-browser when in
                                   scope per PROJECT_CONTEXT §2)
     12) Reporting and Logging   — trace + screenshot + video on failure
                                   wired in playwright.config.ts; NO
                                   console.log; redact secrets in traces
     13) Cleanup Validation      — independent tests, afterEach / fixture
                                   teardown, no order dependence, seeded
                                   data removed
     14) Performance             — no repeated full login (use storageState
                                   fixture), no pointless extra navigation,
                                   no waitForTimeout inflating runtime
6. Build the Coverage Map: rows = screens / journeys touched, columns =
   (Happy / Validation / Edge case / UI state changes / Navigation /
   Responsive / Cross-browser). Each cell is "Covered (test_…)", "Missing",
   or "N/A — reason". Apply Responsive / Cross-browser only when
   PROJECT_CONTEXT §2 puts them in scope. Never silent.
7. Traceability check: every TC-FE-* / TC-WEB-* id touched must declare
   itself in the test title or its first-line docstring AND have a row in
   testcases/TRACEABILITY.md added/updated in the SAME PR.
8. Run / Sonar evidence: pull CI artifact links via gh pr checks <PR> +
   gh run view; or, if the user opted in, run
     cd automation/frontend && npx playwright test --reporter=list,html
     # or full kit pipeline:
     cd automation && python3 scripts/automation/integration/cli/execute.cjs (run via `npm run testrail:execute`)
   and capture totals + per-failure expected/actual + artifact paths
   (automation/frontend/playwright-html/, playwright-report/, trace.zip,
   screenshot.png, video.webm, automation/reports/last_run.json) per
   .cursor/rules/reporting.rules.mdc. If none are available, write
   "Could not verify — <reason>" and lower the recommendation by one tier.
9. Build findings with stable IDs FPR-<PR>-NNN, each carrying:
   Severity (Blocker / Major / Minor), Confidence (High / Medium / Low),
   Category, File::line, Cited rule, Expected vs Actual (one sentence each
   — mandatory), Suggested fix (concrete, role-addressed, no patches).

OUTPUT — write a single Markdown file to:
  documents/output/PR Review/<PR-ID>_FRONTEND_PR_REVIEW.md

<PR-ID> is the PR number padded to at least three digits (e.g.
PR-0123_FRONTEND_PR_REVIEW.md). If a prior review file exists at that
path, rename the old one to <PR-ID>_FRONTEND_PR_REVIEW_<YYYY-MM-DD>.md
before writing the new one.

Use the section order from the skill's "Output template":
  1. Header (PR + URL, branch, author, reviewer, date, commit SHA, file
     buckets, browsers / projects, linked TC-FE/WEB, linked SPEC,
     project surface)
  2. Blocking Issues          (table + bullet expansion, sorted by Confidence)
  3. Improvements
  4. Stability Suggestions
  5. Coverage Map             (every screen / journey × 7 categories)
  6. Traceability Check
  7. Run / Sonar Evidence     (totals + per-failure expected/actual +
                               trace / screenshot / video paths)
  8. Clarification Needed     (Missing Information / Ambiguities / Blocked
                               or Untestable / Assumptions Avoided /
                               Clarification Questions) — MANDATORY,
                               even when empty (mark sub-sections "None")
  9. Approval Recommendation  — exactly one of:
       Approve | Approve with comments | Request changes | Block
     One sentence, then a one-paragraph rationale citing the FPR IDs that
     drove the decision.

HARD CONSTRAINTS:
- Source-bound: every finding cites a file::line and a rule. "Looks
  brittle" alone is not a finding.
- Never invent missing requirements. Spec-silent gaps go under
  Clarification Needed, not Blocker / Major.
- Never approve a PR with any literal credential, token, API key,
  password, or system-under-test base URL anywhere in the diff
  (secrets-and-env.rules §1 / §1a — zero tolerance, drives Block).
- Never approve a PR with page.waitForTimeout / setTimeout / sleep as
  the only synchronization on a new test (frontend-automation.rules
  *Wait Handling* — drives Block).
- Never approve a PR that adds specs without updating
  testcases/TRACEABILITY.md in the same change.
- Never approve a PR that adds a new screen / form spec without at least
  one validation + one error-state case.
- Never approve a PR that disables Playwright trace / screenshot / video
  on failure for changed specs.
- Never approve a PR with try / catch { /* ignore */ } around a Playwright
  action (silenced wait failure).
- Never accept console.log or unredacted sensitive headers in tracked
  source / logs / traces.
- Never accept brittle absolute / positional XPath in a new locator file.
- Never generate the fix patch inside the review file — point at the
  location and rule, then stop.
- Never post the deliverable to the PR automatically — the user decides
  what to share.
- Redact every secret in the deliverable as "<redacted>" — even when
  quoting the violating line.
- Bullet- / table-formatted findings, concise, Blocker first.

WHEN DONE: print a one-paragraph summary in chat with: deliverable path,
counts (Blocker / Major / Minor / Clarifications), which Coverage Map
rows are red, the Approval Recommendation, and a one-line rationale
citing the FPR-<PR>-NNN IDs that drove it. Do NOT post to the PR.
```

---

## One-liner variants

**Quick gate scan (no run evidence available):**

```text
Run qa-frontend-automation-pr-review against PR <NUMBER>. Linked SPEC:
documents/input/SPEC-AUTH.md. Project context:
documents/input/PROJECT_CONTEXT.md. Run evidence: Could not verify.
Save to documents/output/PR Review/PR-<NUMBER>_FRONTEND_PR_REVIEW.md and
tell me whether to merge.
```

**Full review with local Playwright run:**

```text
Run qa-frontend-automation-pr-review for PR <NUMBER>. Linked SPEC and
TC-FE / WEB IDs are in the PR description. Project context:
documents/input/PROJECT_CONTEXT.md. Before grading, pull the PR branch
locally and run
  cd automation/frontend && npx playwright test --reporter=list,html
to generate fresh playwright-html artifacts; cite them (and any
trace.zip / screenshot / video paths) in section 7. Save the deliverable
per the skill, then print the Approval Recommendation.
```

**Re-review after author fixes:**

```text
Re-run qa-frontend-automation-pr-review for PR <NUMBER> against commit
<NEW-SHA>. Compare against the existing
documents/output/PR Review/PR-<NUMBER>_FRONTEND_PR_REVIEW.md — list which
FPR-<NUMBER>-NNN IDs are now resolved (cite the line that no longer
matches the violation), which are still open, and which are newly
introduced. Rename the old file with today's date suffix before writing
the new one.
```

**Composed review (PR touches both API + UI):**

```text
This PR touches both automation/backend/ and automation/frontend/. Run
qa-api-automation-pr-review and qa-frontend-automation-pr-review against
PR <NUMBER>. Save deliverables under
  documents/output/PR Review/PR-<NUMBER>_API_PR_REVIEW.md
  documents/output/PR Review/PR-<NUMBER>_FRONTEND_PR_REVIEW.md
Then print a single combined Approval Recommendation: the worst of the
two recommendations wins (Block > Request changes > Approve with comments
> Approve), with a one-line rationale citing the IDs from each.
```

---

## After the review — what to do with the output

1. **Walk the Clarification Needed section with PM / spec owner.** Resolve open questions before the PR author re-pushes — otherwise the next review will inherit the same ambiguity.
2. **Triage Blocker issues first.** Every Blocker must be addressed before merge. If the recommendation is **Block** (literal secret / base URL, sleep-only sync, swallowed wait failure, trace / screenshot / video disabled), do not merge — even with overrides.
3. **Update `testcases/TRACEABILITY.md`** for any TC-FE-* / TC-WEB-* row flagged in section 6 — `automation-architecture.rules` §4 requires it in the same PR as the spec change.
4. **Re-run the review** (one-liner #3 above) against the new commit SHA. Resolution of an `FPR-<PR>-NNN` row requires a commit + a line that no longer matches the violation, not just a verbal claim.
5. **Reference the deliverable** when summarising the merge to the team — the Approval Recommendation + counts are the audit trail. Attach the trace.zip / screenshot for any failure noted in section 7 so the author can reproduce.
6. **Iterate.** Repeat reviews use the same `FPR-<PR>-NNN` IDs so the resolution chain is trackable across SHAs.
