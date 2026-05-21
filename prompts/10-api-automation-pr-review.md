# API automation PR review — copy-paste prompt

**Use this** when you want the agent to grade an API-automation pull request (under `automation/backend/`) against this kit's Constitution and emit a structured review under `documents/output/PR Review/<PR-ID>_API_PR_REVIEW.md`.

This prompt activates:

- Skill — **`.cursor/skills/qa-api-automation-pr-review/SKILL.md`** (the *how-to*).
- Rule — **`.cursor/rules/api-automation-pr-review.rules.mdc`** (the *what / non-negotiables*).
- Authoring rules being enforced — **`.cursor/rules/api-automation.rules.mdc`**, **`.cursor/skills/qa-api-automation/SKILL.md`** (Constitution).
- Architecture / secrets / quality — **`.cursor/rules/automation-architecture.rules.mdc`**, **`.cursor/rules/secrets-and-env.rules.mdc`**, **`.cursor/rules/sonar-cloud.rules.mdc`**.
- Reporting tone — **`.cursor/rules/reporting.rules.mdc`** + **`.cursor/rules/manual-qa-rules/05-output-review-rules.mdc`** (Clarification Needed).

The output is **upstream of merge**. Approved fixes should be re-reviewed via the same prompt against the new commit SHA — the deliverable's stable `APR-<PR>-NNN` IDs make resolution trackable.

---

## Kit prerequisites (before running this prompt)

| # | Required | How |
|---|---|---|
| 1 | PR identity | PR number / URL (e.g. `https://github.com/<org>/<repo>/pull/123`), branch, author. The agent will run `gh pr view <PR>` itself. |
| 2 | Diff scope | Either the PR is open and accessible via `gh`, or paste the full diff in chat. Reviewing only the `tests/` slice when fixtures / clients / `settings.py` also changed produces a false-clean result. |
| 3 | Linked spec / TC-IDs | `documents/input/SPEC-<FEATURE>.md` for the touched surface, plus `testcases/TC-API-*.md` rows the PR claims to implement. If absent, coverage findings drop to `Confidence: Low` and you'll get a Clarification Question instead of a Critical. |
| 4 | Project context | `documents/input/PROJECT_CONTEX.md` or `PROJECT_CONTEXT.md` (per `AGENTS.md`). Used to know the §2 surface and which roles the *Coverage Map* should cross-check. |

If any are missing, the agent will ask once and stop — do **not** expect it to invent a spec or guess which PR.

---

## Prompt — paste this into Cursor chat

```text
You are the Senior QA Automation Reviewer for API Automation Pull Requests.
Run the API automation PR review for this kit.

INPUTS (fill in before sending):
- PR number / URL:    <e.g. 123 or https://github.com/<org>/<repo>/pull/123>
- Head commit SHA:    <leave blank to take HEAD of the PR branch>
- Base branch:        <main or release/* — leave blank for the PR's stated base>
- Linked SPEC:        <documents/input/SPEC-<FEATURE>.md or path>
- Linked TC-API IDs:  <comma-separated TC-API-001, TC-API-002, … or "see PR description">
- Project context:    <documents/input/PROJECT_CONTEX.md or PROJECT_CONTEXT.md>
- Run evidence:       <CI run URL | "run locally via npm run testrail:execute (see automation/integration/cli/execute.cjs)" | "Could not verify">

PROCESS — follow the workflow in
.cursor/skills/qa-api-automation-pr-review/SKILL.md exactly:

1. Confirm all four inputs above are present. If any are missing, list which
   ones, ask once, then stop.
2. Pull PR metadata and the full diff via gh:
     gh pr view <PR> --json number,title,headRefName,baseRefName,author,
                            headRefOid,url,body,files,changedFiles,
                            additions,deletions
     gh pr diff <PR>
3. Bucket the changed files by layer (tests / clients / payloads / schemas /
   utils / conftest / settings / .env.example / TRACEABILITY / other).
4. Open every touched file at HEAD (do not grade from the diff alone). For
   each test file, also read its corresponding clients/<surface>_client.py,
   payloads/<surface>_payloads.py, and schemas/<name>.schema.json — missing
   schema or duplicated helpers only show up when you cross-reference.
5. Grade each file against the 12 dimensions in
   .cursor/rules/api-automation-pr-review.rules.mdc §4:
     1)  Validate Assertions       — status + body + schema + headers + time
     2)  Hardcoded Data            — credentials, base URLs, static unique payloads
     3)  Environment Variables     — settings.py accessor, .env, fail-loud on missing
     4)  Utility Reusability       — auth helpers, header builders, payload builders
     5)  Payload Design            — Faker / factories / parametrize, no duplication
     6)  Code Structure            — clients/payloads/schemas/utils/tests separation
     7)  Error Handling            — structured error body, no broad except
     8)  Logging and Reporting     — kit logger, redacted secrets, run artifacts
     9)  Naming Standards          — test_<tcid>_<intent>, TC-ID in docstring
     10) Duplicate Code            — < 3% on new code, extract to fixtures/helpers
     11) Test Coverage             — Happy + Validation + Authorization + Business +
                                     Error per endpoint; auth roles 401/403
     12) Security Review           — no secrets in source/log/report, no destructive
                                     calls without RUN_DESTRUCTIVE=1 + cleanup
6. Build the Coverage Map: rows = endpoints touched, columns = (Happy /
   Validation / Authorization / Business logic / Error handling). Each cell is
   "Covered (test_…::test_…)", "Missing", or "N/A — reason". Never silent.
7. Traceability check: every TC-API-* id touched must declare itself in the
   test docstring's first line AND have a row in testcases/TRACEABILITY.md
   added/updated in the SAME PR.
8. Run / Sonar evidence: pull CI artifact links via gh pr checks <PR> +
   gh run view; or, if the user opted in, run
     cd automation && python3 scripts/automation/integration/cli/execute.cjs (run via `npm run testrail:execute`)
   and capture totals + per-failure expected/actual + artifact paths
   (automation/reports/pytest-api-report.html, last_run.json, pytest-junit.xml)
   per .cursor/rules/reporting.rules.mdc. If none are available, write
   "Could not verify — <reason>" and lower the recommendation by one tier.
9. Build findings with stable IDs APR-<PR>-NNN, each carrying:
   Severity (Critical / Major / Minor), Confidence (High / Medium / Low),
   Category, File::line, Cited rule, Expected vs Actual (one sentence each
   — mandatory), Suggested fix (concrete, role-addressed, no patches).

OUTPUT — write a single Markdown file to:
  documents/output/PR Review/<PR-ID>_API_PR_REVIEW.md

<PR-ID> is the PR number padded to at least three digits (e.g.
PR-0123_API_PR_REVIEW.md). If a prior review file exists at that path,
rename the old one to <PR-ID>_API_PR_REVIEW_<YYYY-MM-DD>.md before writing
the new one.

Use the section order from the skill's "Output template":
  1. Header (PR + URL, branch, author, reviewer, date, commit SHA, file
     buckets, linked TC-API-*, linked SPEC, project surface)
  2. Critical Issues   (table + bullet expansion, sorted by Confidence)
  3. Major Improvements
  4. Best Practice Suggestions
  5. Coverage Map      (every endpoint × 5 categories)
  6. Traceability Check
  7. Run / Sonar Evidence
  8. Clarification Needed (Missing Information / Ambiguities / Blocked or
     Untestable / Assumptions Avoided / Clarification Questions) —
     MANDATORY, even when empty (mark sub-sections "None")
  9. Approval Recommendation — exactly one of:
       Approve | Approve with comments | Request changes | Block
     One sentence, then a one-paragraph rationale citing the APR IDs that
     drove the decision.

HARD CONSTRAINTS:
- Source-bound: every finding cites a file::line and a rule. "Looks bad"
  alone is not a finding.
- Never invent missing requirements. Spec-silent gaps go under
  Clarification Needed, not Critical / Major.
- Never approve a PR with any literal credential, token, API key,
  password, or system-under-test base URL anywhere in the diff
  (secrets-and-env.rules §1 / §1a — zero tolerance, drives Block).
- Never approve a PR that adds tests without updating
  testcases/TRACEABILITY.md in the same change.
- Never approve a PR that adds an endpoint test without at least one
  negative + one auth-failure case.
- Never accept retry / except-swallow patterns that mask an assertion
  failure (sonar-cloud.rules §3 #7).
- Never generate the fix patch inside the review file — point at the
  location and rule, then stop.
- Never post the deliverable to the PR automatically — the user decides
  what to share.
- Redact every secret in the deliverable as "<redacted>" — even when
  quoting the violating line.
- Bullet- / table-formatted findings, concise, Critical first.

WHEN DONE: print a one-paragraph summary in chat with: deliverable path,
counts (Critical / Major / Minor / Clarifications), which Coverage Map
rows are red, the Approval Recommendation, and a one-line rationale citing
the APR-<PR>-NNN IDs that drove it. Do NOT post to the PR.
```

---

## One-liner variants

**Quick gate scan (no run evidence available):**

```text
Run qa-api-automation-pr-review against PR <NUMBER>. Linked SPEC:
documents/input/SPEC-USERS.md. Project context:
documents/input/PROJECT_CONTEXT.md. Run evidence: Could not verify.
Save to documents/output/PR Review/PR-<NUMBER>_API_PR_REVIEW.md and tell
me whether to merge.
```

**Full review with local run:**

```text
Run qa-api-automation-pr-review for PR <NUMBER>. Linked SPEC and TC-API
IDs are in the PR description. Project context:
documents/input/PROJECT_CONTEXT.md. Before grading, pull the PR branch
locally and run npm run testrail:execute (see automation/integration/cli/execute.cjs) to
generate fresh pytest-api-report.html / last_run.json artifacts; cite
them in section 7. Save the deliverable per the skill, then print the
Approval Recommendation.
```

**Re-review after author fixes:**

```text
Re-run qa-api-automation-pr-review for PR <NUMBER> against commit
<NEW-SHA>. Compare against the existing
documents/output/PR Review/PR-<NUMBER>_API_PR_REVIEW.md — list which
APR-<NUMBER>-NNN IDs are now resolved (cite the line that no longer
matches the violation), which are still open, and which are newly
introduced. Rename the old file with today's date suffix before writing
the new one.
```

---

## After the review — what to do with the output

1. **Walk the Clarification Needed section with PM / spec owner.** Resolve open questions before the PR author re-pushes — otherwise the next review will inherit the same ambiguity.
2. **Triage Critical issues first.** Every Critical must be addressed before merge. If the recommendation is **Block** (literal secret / base URL, destructive call without opt-in, swallowed failure), do not merge — even with overrides.
3. **Update `testcases/TRACEABILITY.md`** for any TC-API-* row flagged in section 6 — automation-architecture.rules §4 requires it in the same PR as the test change.
4. **Re-run the review** (one-liner #3 above) against the new commit SHA. Resolution of an `APR-<PR>-NNN` row requires a commit + a line that no longer matches the violation, not just a verbal claim.
5. **Reference the deliverable** when summarising the merge to the team — the Approval Recommendation + counts are the audit trail.
6. **Iterate.** Repeat reviews use the same `APR-<PR>-NNN` IDs so the resolution chain is trackable across SHAs.
