---
name: qa-api-automation-pr-review
description: >-
  Reviews API-automation pull requests under automation/backend/ (pytest +
  requests + responses) against this kit's Constitution and produces a
  structured deliverable under
  documents/output/PR Review/<PR-ID>_API_PR_REVIEW.md. Reads the PR diff via
  gh / git, opens touched files at HEAD, grades the PR across 12 dimensions
  (Assertions, Hardcoded Data, Env Vars, Reusability, Payload Design, Code
  Structure, Error Handling, Logging & Reporting, Naming, Duplication, Test
  Coverage, Security), emits findings with stable APR-<PR>-NNN ids, Severity
  (Critical / Major / Minor), Confidence (High / Medium / Low), and a
  mandatory Approval Recommendation (Approve / Approve with comments /
  Request changes / Block). Use when the user asks to review an API
  automation PR, audit a backend test diff, grade a pytest API suite change,
  validate a TC-API-* implementation against the spec, or check an API
  automation branch for hardcoded secrets, missing negative coverage, or
  Sonar-mappable smells before merge.
---

# API automation PR review — this repository

Authoritative contract: **`.cursor/rules/api-automation-pr-review.rules.mdc`** — this skill is the *how-to*. It does not redefine the rules.

**Sister skills / rules to compose with:**

- **`qa-api-automation`** (`.cursor/skills/qa-api-automation/SKILL.md`) — the *authoring* skill the PR is supposed to follow. The Constitution there is what this review enforces.
- **`sonar-cloud-skill`** (`.cursor/skills/sonar-cloud-skill/SKILL.md`) — the static-analysis layer. This review surfaces the same findings *the Sonar gate would block on* (broad `except`, `print`, duplication, missing coverage), then defers to Sonar for the actual gate.
- **`qa-test-plan-and-reporting`** (`.cursor/skills/qa-test-plan-and-reporting/SKILL.md`) — the run-evidence side. The review's *Run / Sonar Evidence* section uses the same artifact paths (`pytest-api-report.html`, `last_run.json`, junit) this skill defines.
- **`.cursor/rules/api-automation.rules.mdc`** + **`.cursor/rules/automation-architecture.rules.mdc`** + **`.cursor/rules/secrets-and-env.rules.mdc`** + **`.cursor/rules/sonar-cloud.rules.mdc`** + **`.cursor/rules/reporting.rules.mdc`** + **`.cursor/rules/manual-qa-rules/05-output-review-rules.mdc`** — the citable rules every finding must point at.

## When to use this skill

Invoke when the user asks any of:

- "Review this API automation PR."
- "Grade PR #123 for backend test changes."
- "Audit this pytest diff before merge."
- "Check if this branch hardcodes any secrets / base URLs / payloads."
- "Does this PR have negative coverage for the new endpoint?"
- "Is `testcases/TRACEABILITY.md` updated in this change?"
- "Should we approve / block this API test PR?"

If the user instead asks to **author** API tests (not review them), hand off to **`qa-api-automation`**. If the user wants the actual Sonar gate state (not a kit-side opinion), defer to **`sonar-cloud-skill`** and the SonarCloud bot.

## Inputs you must collect before starting

The review is invalid without all four (per the rule §1):

1. **PR identity** — PR number / URL, branch (head → base), author. Get via `gh pr view <number> --json number,title,headRefName,baseRefName,author,headRefOid,url,body,files` (read `.cursor/rules/README.md` and `AGENTS.md` for the kit's `gh` conventions).
2. **Diff scope** — full diff of every file the PR touches, not just `tests/`. Get via `gh pr diff <number>` or `git fetch origin pull/<number>/head:pr-<number> && git diff $(git merge-base HEAD pr-<number>)...pr-<number>`. Reviewing only the test layer when fixtures / clients / `settings.py` also changed produces a false-clean result.
3. **Linked spec / TC-IDs** — `documents/input/SPEC-<FEATURE>.md` for the affected surface, plus the `testcases/TC-API-*.md` rows referenced by the PR description or commit messages. If absent, mark coverage findings `Confidence: Low` and add a Clarification Question.
4. **Active project context** — `documents/input/PROJECT_CONTEX.md` or `PROJECT_CONTEXT.md` (`AGENTS.md` precedence). Used for §2 surface and the *role × endpoint* matrix in dimension 11.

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
- File-change buckets: `automation/backend/tests/` | `automation/backend/clients/` | `automation/backend/payloads/` | `automation/backend/schemas/` | `automation/backend/utils/` | `automation/backend/conftest.py` | `automation/backend/settings.py` | `testcases/TRACEABILITY.md` | `testcases/TC-API-*.md` | `automation/backend/.env.example` | other
- Total LOC added / removed; flag PRs over ~500 LOC for split-PR suggestion in *Best Practice Suggestions* (cite split rationale, do not block on size alone)

### Step 2 — Open every touched file at HEAD

The diff alone is not enough. For every changed file, read the current version on the PR branch using the Read tool. For each test file, also read its **test target** in the same surface (the corresponding `clients/<surface>_client.py`, `payloads/<surface>_payloads.py`, and `schemas/<name>.schema.json` if present). Cross-references catch:

- Tests asserting status only because the schema file is missing.
- Tests duplicating an auth helper that already exists in `utils/auth.py`.
- Tests inlining a base URL because a new accessor in `settings.py` was forgotten.
- Tests calling a client method that swallows exceptions.

Record (in memory) for each test file:

- TC-API-* IDs declared (first line of each test docstring)
- For each test: method name, intent, asserted status codes, schema referenced (yes / no), body invariants asserted, headers asserted, response time asserted, parametrize ids
- For each new helper / fixture / client method: type hints? docstring? coverage by an existing test?

### Step 3 — Grade against the 12 dimensions

Walk every changed file through the dimension matrix in **`api-automation-pr-review.rules.mdc` §4**. For each violation, build a row with:

- Stable id `APR-<PR>-NNN` (zero-padded to three digits, increasing across the deliverable)
- **Severity** — `Critical` (blocks merge), `Major` (must address but does not block), `Minor` (polish)
- **Confidence** — `High` (clearly violates a cited rule), `Medium` (likely violation, needs author confirmation), `Low` (depends on a clarification — log a Question too)
- **Category** — Assertions / Hardcoded Data / Env / Reusability / Payload / Structure / Error Handling / Logging / Naming / Duplication / Coverage / Security / Traceability
- **File::line(s)** — exact pointer (`automation/backend/tests/test_users.py:42-58`)
- **Cited rule** — e.g. `secrets-and-env.rules §1a`, `qa-api-automation Constitution MUST DO 2`, `sonar-cloud.rules §3 #7`
- **Expected vs Actual** — one sentence each. **Mandatory.**
- **Suggested fix** — concrete, role-addressed, references the file / accessor / fixture to use. Do **not** generate the patch in the deliverable.

Apply the severity bumps the rule defines (e.g. literal credential = always `Critical` + `Block`, status-only assertion = `Major`, unredacted secret in a captured log = `Critical`).

### Step 4 — Build the Coverage Map

For every endpoint touched in the diff, populate a row in the *Coverage Map* (§5 of the deliverable):

| Endpoint | Happy | Validation | Authorization | Business logic | Error handling |
|---|---|---|---|---|---|
| `POST /users` | Covered (`test_create_user_returns_201`) | Covered (`test_create_user_missing_email_returns_422`) | **Missing** — no `401` / `403` cases | N/A — no business rules in spec | **Missing** — no `5xx` / rate-limit case |

Cells use `Covered (test_<name>)`, `Missing` (drives a Critical / Major in §11 of the rule), or `N/A — <reason>` (never silent). If a row is entirely `Missing` the recommendation cannot be Approve.

### Step 5 — Traceability check

For each TC-API-* id touched in the diff:

- Is the id declared in the test docstring's first line?
- Is `testcases/TRACEABILITY.md` updated **in the same PR** with the file::test path?
- Is the corresponding `testcases/TC-API-*.md` present (or a TBD row)?

Missing TRACEABILITY rows → automatic Critical (`automation-architecture.rules` §4).

### Step 6 — Run / Sonar evidence

Try, in order, to obtain run evidence for the PR branch:

1. CI artifact links from `gh pr checks <PR>` and `gh run view <run-id> --log` for the most recent successful run.
2. Local re-run if the user opted in: `cd automation && python3 scripts/automation/integration/cli/execute.cjs (run via `npm run testrail:execute`)` (per `execution.rules`). Capture totals + any failure expected/actual + artifact paths (`automation/reports/pytest-api-report.html`, `last_run.json`, `pytest-junit.xml`) per `reporting.rules`.
3. Sonar quality-gate state if the integration is wired: `gh api repos/<org>/<repo>/commits/<sha>/check-runs --jq '.check_runs[] | select(.name|test("Sonar"; "i"))'` or the SonarCloud project URL.

If none are available, write `Could not verify — <reason>` in §7 of the deliverable and lower the recommendation by one tier (Approve → Approve with comments → Request changes).

### Step 7 — Write the deliverable

Path: **`documents/output/PR Review/<PR-ID>_API_PR_REVIEW.md`** (e.g. `PR-0123_API_PR_REVIEW.md`). If a prior review file exists at the same path, **rename it** `<PR-ID>_API_PR_REVIEW_<YYYY-MM-DD>.md` first.

Use the section order from rule §2 (Header → Critical → Major → Minor → Coverage Map → Traceability → Run / Sonar Evidence → **Clarification Needed (mandatory)** → Approval Recommendation).

### Step 8 — Hand back

Print a one-paragraph summary in chat with: deliverable path, counts (Critical / Major / Minor / Clarifications), which Coverage Map rows are red, the Approval Recommendation, and a one-line rationale citing the issue IDs that drove it. Do **not** post the deliverable to the PR automatically — the user decides what to share.

## Output template

Use this skeleton verbatim (replace `<...>` placeholders):

```markdown
# API Automation PR Review — PR-<NNN> "<title>"

| Item | Value |
|---|---|
| PR | https://github.com/<org>/<repo>/pull/<NNN> |
| Branch | <head-branch> → <base-branch> |
| Author | @<author> |
| Reviewer | agent (model: <model name>) |
| Date | YYYY-MM-DD |
| Commit reviewed | <head-sha> |
| Files changed | <count> (tests: <N>, clients: <N>, payloads: <N>, schemas: <N>, utils: <N>, conftest: <Y/N>, settings: <Y/N>, .env.example: <Y/N>, traceability: <Y/N>) |
| Linked TC-API-* | TC-API-007, TC-API-008, … |
| Linked SPEC | documents/input/SPEC-USERS.md §3 |
| Project surface | API (from PROJECT_CONTEXT §2) |

## 1. Critical Issues

| Issue ID | Category | Severity | Confidence | File::line | Cited rule | Expected vs Actual | Suggested fix |
|---|---|---|---|---|---|---|---|
| APR-123-001 | Hardcoded Data | Critical | High | automation/backend/clients/users_client.py:14 | secrets-and-env.rules §1a | **Expected:** base URL from `settings.users_api_base_url()`. **Actual:** literal `https://api.example.com` in `BASE_URL = …`. | Move to `automation/backend/.env` as `USERS_API_BASE_URL`, expose via `settings.py`, inject into the client constructor. |
| APR-123-002 | Coverage | Critical | High | automation/backend/tests/test_users.py | api-automation.rules *Functional Coverage* | **Expected:** at least one 4xx negative + one 401/403 case for `POST /users`. **Actual:** only `test_create_user_returns_201`. | Add `test_create_user_missing_email_returns_422` and `test_create_user_unauthenticated_returns_401`. |

(then bullet-expand each row with the same APR id for readers who scan instead of read tables)

## 2. Major Improvements

| Issue ID | Category | Severity | Confidence | File::line | Cited rule | Expected vs Actual | Suggested fix |
|---|---|---|---|---|---|---|---|
| APR-123-010 | Assertions | Major | High | automation/backend/tests/test_users.py:48 | qa-api-automation Constitution MUST DO 1 | **Expected:** body + schema assertion in addition to status. **Actual:** asserts only `r.status_code == 200`. | Add `assert_matches_schema(r.json(), "user.schema.json")` and at least one body invariant. |

## 3. Best Practice Suggestions

| Issue ID | Category | Severity | Confidence | File::line | Cited rule | Expected vs Actual | Suggested fix |
|---|---|---|---|---|---|---|---|
| APR-123-020 | Naming | Minor | Medium | automation/backend/tests/test_users.py:73 | automation-architecture.rules §3 | **Expected:** `test_tc_api_009_*` prefix matching the TC-ID. **Actual:** `test_post_user_works`. | Rename and update the docstring's first line to `TC-API-009 — happy path create user`. |

## 4. Coverage Map

| Endpoint | Happy | Validation | Authorization | Business logic | Error handling |
|---|---|---|---|---|---|
| POST /users | Covered (`test_create_user_returns_201`) | **Missing** | **Missing** | N/A — no business rules in spec | **Missing** |
| GET /users/:id | Covered (`test_get_user_returns_200`) | N/A — id is a path param, validation lives at the router | **Missing** — no 401 case | N/A | Covered (`test_get_user_404_when_missing`) |

## 5. Traceability Check

| TC-API-* | Test path | TRACEABILITY.md updated? |
|---|---|---|
| TC-API-007 | automation/backend/tests/test_users.py::test_create_user_returns_201 | Yes |
| TC-API-008 | automation/backend/tests/test_users.py::test_get_user_returns_200 | **No — Critical** |

## 6. Run / Sonar Evidence

- pytest run: <Could not verify — CI run for this commit not yet available> | Verified: `automation/reports/pytest-api-report.html` (5 passed, 0 failed, 0 skipped, 12s)
- Failures (if any): for each, expected vs actual + artifact path per reporting.rules.
- Sonar gate: <Green | Red on duplication 4.1% on automation/backend/utils/auth.py | Could not verify>

## 7. Clarification Needed

**Missing Information**
- SPEC does not state whether `POST /users` should reject duplicate emails with 409 or 422.

**Ambiguities**
- TC-API-008 description says "happy path" but the parametrize block also covers two negative ids — split or rename?

**Blocked or Untestable**
- Rate-limit case (`429`) requires a backend that surfaces `Retry-After` — not yet wired.

**Assumptions Avoided**
- Did **not** assume the new `clients/users_client.py::create()` retries on 502; spec is silent.

**Clarification Questions**
1. Should duplicate-email creation return 409 or 422?
2. Is the new `users` surface in scope for the destructive-delete cleanup pattern?
3. Is the `429` rate-limit assertion expected in v1?

## 8. Approval Recommendation

**Request changes.** PR introduces 2 Critical issues (`APR-123-001` literal base URL, `APR-123-002` missing negative + auth coverage for `POST /users`) and 1 Major (`APR-123-010` status-only assertion); `testcases/TRACEABILITY.md` is missing the row for TC-API-008. Resolve all Criticals and the TRACEABILITY gap, then request a re-review against the new commit SHA.
```

## Severity scoring — quick reference

| Severity | When to use | Effect on recommendation |
|---|---|---|
| **Critical** | Cited rule explicitly forbids the pattern (literal secret / base URL, missing negative for a new endpoint, broad `except` swallowing failure, unredacted token in a log, destructive call without opt-in, missing TRACEABILITY row for a new test). | Drives **Request changes** at minimum, **Block** if the category is Hardcoded Data / Env / Security. |
| **Major** | Materially weakens the suite but does not violate a hard rule (status-only assertion when a schema exists, duplicated payload across ≥ 2 tests, inline `os.environ`, missing 5xx assertion when the spec defines one, generic test name on a new test). | More than 3 → **Request changes**. ≤ 3 with concrete fixes → **Approve with comments**. |
| **Minor** | Polish, naming, parametrize opportunity, missing type hint on a helper, redundant docstring. | Never blocks; appears in §3 of the deliverable. |

## Confidence scoring — quick reference

| Confidence | When to use | Escalation |
|---|---|---|
| **High** | Diff clearly violates a cited rule. | Always lands in §1 / §2 with the suggested fix. |
| **Medium** | Likely violation, but the diff context (or the spec) leaves room for interpretation. | Add a Clarification Question and an "if confirmed, becomes Critical / Major" note in *Suggested fix*. |
| **Low** | Both the diff and the spec are ambiguous. | Move to **Clarification Needed**, do not list as a finding. |

## Approval Recommendation gate — quick reference

| Outcome | Conditions (all must hold) |
|---|---|
| **Approve** | 0 Critical, 0 Major, every TRACEABILITY row present, run evidence green, no Sonar-mappable findings on changed files. |
| **Approve with comments** | 0 Critical, ≤ 3 Major *with concrete fixes*, every TRACEABILITY row present, run evidence green. |
| **Request changes** | Any Critical, OR > 3 Major, OR missing TRACEABILITY row, OR run evidence missing for changed test files, OR Sonar gate red on changed files. |
| **Block** | Any Critical in **Hardcoded Data**, **Env**, or **Security** categories. Or destructive call without opt-in + cleanup. Or test that catches and silently passes on a real failure. |

## Hard "won't do"

- ❌ Will **not** start the review without all four inputs from §1 of the rule. Will ask once, list missing, stop.
- ❌ Will **not** grade the PR from the description / commit messages alone — reads the diff and opens touched files at HEAD.
- ❌ Will **not** approve a PR with any literal credential, token, API key, password, or system-under-test base URL anywhere in the diff.
- ❌ Will **not** approve a PR that adds tests without updating `testcases/TRACEABILITY.md` in the same change.
- ❌ Will **not** approve a PR that adds an endpoint test without at least one negative + one auth-failure case.
- ❌ Will **not** mark *Approve* when run / Sonar evidence is missing for changed test files (uses *Approve with comments* + a `Could not verify` line in §7 instead, or *Request changes* if other gaps exist).
- ❌ Will **not** generate the fix patch inside the review file — points at the location and rule, then stops.
- ❌ Will **not** post the deliverable as the PR comment automatically — the user decides what to share.
- ❌ Will **not** embed any secret, token, signed URL, or `.env` value in the deliverable. Even when quoting a violating line, redacts the value with `<redacted>`.
- ❌ Will **not** overwrite a previous `<PR-ID>_API_PR_REVIEW.md` — renames the old to `<PR-ID>_API_PR_REVIEW_<YYYY-MM-DD>.md` first.
