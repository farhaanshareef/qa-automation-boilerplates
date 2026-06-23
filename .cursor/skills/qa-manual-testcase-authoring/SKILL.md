---
name: qa-manual-testcase-authoring
description: >-
  Authors detailed manual test cases for a feature from a specification or user
  story. Covers positive, negative, boundary, integration, security, performance
  cases across UI, API, and database layers, following the standard kit schema
  so each case is execution-ready AND automation-ready. Use when the user asks
  to write/generate/update manual testcases, TC-<FEATURE>.md, test suite from
  spec or user story, or requests testcases ready for handoff to Playwright /
  pytest / Appium automation.
---

# Manual test case authoring — this repository

## Constitution — non-negotiable (read before writing any case)

### MUST DO
1. **Source-bound** — every case maps to an explicit spec section, Req ID, or user-story ID. If the source is silent, log it under **Spec gaps**, do **not** invent behavior.
2. **Full coverage matrix** — for each in-scope module, generate cases across the **functional dimensions** (Positive, Negative, Boundary, Integration) **and** the **technical dimensions** that the spec implies (UI, API, Database, Security, Performance).
3. **Standard schema on every case** — ID, Title, Spec reference, Module/Layer, Type, Priority, Preconditions, Test data, Steps, Expected results, Postconditions, Automation readiness, Notes. Missing any field = incomplete.
4. **Execution-ready steps** — numbered, actionable, observable. No "verify it works", no "check functionality".
5. **Automation-ready** — include selectors (`data-testid`/role/name), request contracts (method/path/headers/body), DB assertions, and a clear `Automation readiness` field so a later Playwright / pytest / Appium engineer can translate the case without re-analyzing the spec. See **`.cursor/rules/manual-qa-rules/09-automation-readiness-rules.mdc`**.
6. **Mandatory gaps section** at the end of the suite per **`05-output-review-rules.mdc`**.
7. **Traceability** updated — new TC-IDs added to **`testcases/TRACEABILITY.md`** (automation path left blank until scripts exist; **TestRail ID** = `TBD` until publish).
8. **Coverage review gate (automatic)** — immediately after saving the TC file, run **`manual-testcase-coverage-review`** and write **`documents/output/Manual TC Coverage Review/REVIEW_<FEATURE>_FIVE_LENS.md`** before offering TestRail publish.

### WON'T DO
- **Won't** invent acceptance criteria, field limits, error codes, or status codes not in the spec.
- **Won't** produce vague steps / expected results ("works correctly", "see the right screen").
- **Won't** merge unrelated layers into one case (one UI+API+DB megastep). Cross-layer assertions belong in **Integration** cases with ordered steps.
- **Won't** duplicate scenarios across cases — parameterize instead.
- **Won't** add security or performance cases unless the spec / NFR explicitly or implicitly (auth, PII, payments, stated SLAs) requires them; do **not** pad the suite.
- **Won't** produce security/performance/DB cases that can't be executed by a human or measured by automation (no "test SQL injection is impossible" — list concrete payloads and expected rejection behavior).

### Core responsibilities
1. Parse the spec / user story and produce a **requirement inventory**.
2. Decompose into **modules** (UI screens, API endpoints, data entities, jobs, integrations).
3. Generate the **coverage matrix** — Positive / Negative / Boundary / Integration × UI / API / DB / Security / Performance.
4. Write **detailed cases** in the standard schema under **`testcases/TC-<FEATURE>.md`**.
5. Maintain **traceability** Req → TC and update **`testcases/TRACEABILITY.md`**.
6. Close the document with **gaps, assumptions-avoided, and clarification questions**.
7. Hand off to automation — each TC marked `ToBeAutomated: Yes/No` with the target layer (Playwright / pytest / Appium) and rationale when `No`.
8. **TestRail gate** — only **after** the Five-Lens coverage review report approves publish (`TestRail publish allowed | Yes`), ask the user once: publish to TestRail now (`qa-testrail-publish`) or review first (dry-run commands).

---

## Five-Lens coverage review (automatic — before TestRail)

**Immediately after** saving `testcases/TC-<FEATURE>.md`, invoke **`manual-testcase-coverage-review`** (skill: **`.cursor/skills/qa-manual-testcase-coverage-review/SKILL.md`**).

**Mandatory report:**

`documents/output/Manual TC Coverage Review/REVIEW_<FEATURE>_FIVE_LENS.md`

Summarize lens scores and gate status for the user. Then run the **post-review user flow** (coverage % → recommended cases → append/skip → TestRail publish/skip). **Do not** offer TestRail until the append gate is resolved.

---

## TestRail publish (after append gate + coverage review)

After the user resolves the **recommended testcase append** gate (Append or Skip), and when **`TestRail publish allowed | Yes`**:

**Ask once:**

> **Publish manual cases to TestRail?**
> - **Publish now** → delegate to **`.cursor/agents/qa-testrail-publish.md`**
> - **Skip** → proceed to automation hand-off

When the user confirms **publish now**, delegate to **`.cursor/agents/qa-testrail-publish.md`**.

When the user chooses **skip** or **review first**, provide dry-run commands if helpful:

```bash
# Single TC file (uses **User story / epic:** US-* from file header as TestRail root folder)
python3 automation/integration/testrail/publish_manual_cases.py \
  --file testcases/TC-<FEATURE>.md --dry-run

python3 automation/integration/testrail/publish_manual_cases.py \
  --file testcases/TC-<FEATURE>.md

# All TC-*.md in folder — each file → its own US-* section (reuse if exists)
python3 automation/integration/testrail/publish_manual_cases.py \
  --folder testcases/ --dry-run

python3 automation/integration/testrail/publish_manual_cases.py \
  --folder testcases/
```

Every TC file header must include **`**User story / epic:** US-<ID>`** before publish.

---

## When to use this skill

Use this skill when the user:

- Pastes a spec, PRD, acceptance criteria, or user story and asks for **test cases**, **TC file**, **manual suite**, **detailed testcases**, or **testcases ready for automation**.
- References **`documents/input/SPEC*.md`** or a user story ID and asks you to produce / update **`testcases/TC-<FEATURE>.md`**.
- Says "write manual testcases before we automate" or "add negative / boundary / security / performance / DB cases".

Do **not** use this skill for test **plans** (use **`qa-test-plan-and-reporting`**) or for translating existing cases into code (use the automation skills).

---

## Mandatory rule bindings

Read and obey these alongside this skill:

| Rule file | When | Why |
|-----------|------|-----|
| **`.cursor/rules/manual-qa-rules/01-global-qa-rules.mdc`** | always | Source-bound, traceability, scope, no-hallucination |
| **`.cursor/rules/manual-qa-rules/05-output-review-rules.mdc`** | always | Schema, executable steps, mandatory gaps section |
| **`.cursor/rules/manual-qa-rules/02-backend-qa-rules.mdc`** | API / backend in scope | API contract coverage |
| **`.cursor/rules/manual-qa-rules/03-frontend-qa-rules.mdc`** | Web / UI in scope | UI behavior & states |
| **`.cursor/rules/manual-qa-rules/04-mobile-qa-rules.mdc`** | Mobile in scope | iOS/Android isolation |
| **`.cursor/rules/manual-qa-rules/06-database-qa-rules.mdc`** | Persistence in scope | Data integrity, state, migrations |
| **`.cursor/rules/manual-qa-rules/07-security-qa-rules.mdc`** | Auth / PII / payments in scope | AuthN/Z, injection, data exposure |
| **`.cursor/rules/manual-qa-rules/08-performance-qa-rules.mdc`** | NFR / SLA in scope | Response time, throughput, limits |
| **`.cursor/rules/manual-qa-rules/09-automation-readiness-rules.mdc`** | always when feeding automation | Detail sufficient for later code |
| **`.cursor/rules/test-case-design.rules.mdc`** | always | BVA, partitioning, decision tables, state transitions |
| **`.cursor/rules/TESTCASE_FROM_SPEC.prompt.md`** | spec → cases | End-to-end generation workflow |

Conflict resolution: prefer the **stricter** no-assumption / source-bound behavior.

---

## Authoring workflow (execute in order)

### 1. Read the inputs

1. **Context** — **`documents/input/PROJECT_CONTEX.md`** if present, else **`documents/input/PROJECT_CONTEXT.md`**. Capture **§2 Primary QA automation surface** (`Web` / `Mobile` / `API` / `Mixed`).
2. **Spec** — **`documents/input/SPEC-<FEATURE>.md`** (or the file/paste the user @-mentions). For user stories, treat the story + its acceptance criteria as the spec.
3. If either is missing, **ask once** (don't invent) and point to the template (`templates/PROJECT_CONTEXT_TEMPLATE.md`, `templates/SPEC_TEMPLATE.md`).

### 2. Requirement inventory

Create a compact table before writing any case:

| Req ID | Description | Layer(s) | Roles | Acceptance criterion |
|--------|-------------|----------|-------|----------------------|

- Use the spec's own IDs when available (FR-01, AC-3); otherwise assign stable IDs you will reuse in the TC `Spec reference` column.
- Every row must become **≥ 1** TC-ID.

### 3. Module decomposition

From the spec, list:

- **UI screens / components** (web or mobile).
- **API endpoints** (method + path + role).
- **Data entities / tables** (fields, constraints, relationships, state machines).
- **Integrations** (webhooks, email/SMS, payment gateways, third-party APIs).
- **Jobs / async flows** (queues, schedulers, retries).

Each module will be a group header in the TC file.

### 4. Coverage matrix — plan before writing

Build a planning matrix. **Every cell that the spec supports must have at least one case.**

| Module | Positive | Negative | Boundary | Integration | Security | Performance |
|--------|----------|----------|----------|-------------|----------|-------------|
| UI: Login | TC-UI-001 | TC-UI-002, 003 | TC-UI-004 | TC-INT-001 | TC-SEC-001..003 | TC-PERF-001 |
| API: `POST /auth/login` | TC-API-010 | TC-API-011..014 | TC-API-015 | TC-INT-001 | TC-SEC-004..007 | TC-PERF-002 |
| DB: `users`, `sessions` | TC-DB-020 | TC-DB-021 | TC-DB-022 | TC-INT-001 | TC-SEC-008 | — |

Leave a cell blank **only if** the dimension does not apply (with a short justification in the gaps section).

### 5. Write each case (standard schema)

Use the template in **`templates/TC_SUITE_TEMPLATE.md`** and the detailed per-case layout below. One case = one markdown block. Group cases by module and by type.

### 6. Close the document

- **Traceability matrix** Req → TC at the top.
- **Spec gaps**, **Assumptions avoided**, **Clarifications needed** at the bottom per `05`.
- Update **`testcases/TRACEABILITY.md`** with the new TC-IDs (Automation column = `TBD`).

---

## Standard per-case schema (mandatory on every TC)

```markdown
### TC-<AREA>-<NNN> — <Short title>

| Field | Value |
|-------|-------|
| **Spec reference** | FR-01, §3.2 (or User Story US-123, AC-2) |
| **Module / Layer** | UI \| API \| DB \| Mobile \| Integration |
| **Type** | Positive \| Negative \| Boundary \| Integration \| Security \| Performance |
| **Priority** | P0 \| P1 \| P2 \| P3 |
| **Actor / Role** | Guest \| User \| Admin \| Service (as defined by the spec) |
| **Preconditions** | Accounts, seed data, feature flags, environment |
| **Test data** | Concrete values, edge values, payloads, or a parameter table |
| **Steps** | 1. … <br>2. … <br>3. … |
| **Expected results** | 1. … <br>2. … (mapped 1:1 to steps where possible) |
| **Postconditions / cleanup** | Rows deleted, session revoked, state reset |
| **Automation readiness** | `ToBeAutomated: Yes` / `No` · **Target layer:** Playwright / pytest-API / Appium · **Reason if No:** … |
| **Notes / dependencies** | Linked TCs, blocked-by TBD, flaky risks |
```

**Selectors / contract subsections** attach under the case when the layer requires them:

- **API cases** add a **Request** block (method, path, headers, query, body) + **Response** block (status, body shape, error schema).
- **UI cases** add a **Selectors** block (prefer `data-testid`, fall back to role/name) + **Visible assertions** (text, URL, console/network) per **`03-frontend-qa-rules.mdc`**.
- **DB cases** add a **Data assertions** block (table, columns, WHERE clause, expected row count / values / absence) per **`06-database-qa-rules.mdc`**.
- **Mobile cases** add **Screen / activity**, **accessibility id or resource id**, **gestures**, per **`04-mobile-qa-rules.mdc`**.

---

## Coverage dimensions — what each one demands

### Positive
- Happy-path for each user journey and each role explicitly in the spec.
- Minimum **one** per acceptance criterion.

### Negative
- Invalid inputs (format, type, missing required fields).
- Forbidden actions (wrong role, revoked token, inactive account).
- Business-rule violations (e.g. discount on ineligible order).
- Error messages, HTTP status codes, UI banners — **only** values documented in the spec; otherwise mark `contract TBD`.

### Boundary (BVA + partitioning)
- Numeric / length / date limits: **min**, **max**, **just inside**, **just outside**, **empty / null**.
- Collections: **empty**, **1**, **N**, **N+1** where pagination or limits apply.
- Time: **before**, **at**, **after** deadlines / TTLs.
- Use a **sub-case matrix** (5a, 5b, …) for one requirement with many input variants.

### Integration
- Cross-module, ordered flows: UI → API → DB, API → webhook → retry, job → email → UI notification.
- Each step names the layer it crosses and its observable outcome.
- Third-party dependencies: either **mocked** (state the mock contract) or **sandboxed** (state the environment).

### Security (apply **`07-security-qa-rules.mdc`** when auth/PII/payments in scope)
- **AuthN**: login required, token expiry, refresh, logout, session fixation, lockout after N failures (only if specified).
- **AuthZ**: per-role allow/deny matrix — every protected endpoint tested with each role *including unauthorized*.
- **Input injection** (only when applicable): SQL / NoSQL / command / LDAP / XSS payload → expect rejection + no stored payload.
- **IDOR / tampering**: user A cannot access user B's resource via ID manipulation.
- **Sensitive data exposure**: PII not in response bodies / logs / URLs / error messages.
- **Rate limiting / lockout**: only when explicitly specified; otherwise flag as spec gap.
- **Transport**: HTTPS enforced, secure / HttpOnly cookies — only when mandated.

### Performance (apply **`08-performance-qa-rules.mdc`** when NFR/SLA in scope)
- **Response time** per endpoint / page against the documented SLA (e.g. p95 < 3 s).
- **Payload size** / page weight boundaries when specified.
- **Concurrent users** / **throughput** — only when the NFR specifies a target; otherwise flag.
- **Pagination / list size** — rendering a full page and last page must stay within the documented limit.
- **Timeout behavior** — long-running calls respect the documented client / server timeout.

### UI (apply **`03-frontend-qa-rules.mdc`**)
- States: default, filled, empty, loading, success, error, disabled.
- Validation: inline message text + timing (on blur / on submit per spec).
- Navigation: URL sync, back/forward, deep links, redirects, blocked routes.
- Accessibility cases **only** when a11y is in the spec.

### API (apply **`02-backend-qa-rules.mdc`**)
- Every endpoint × every role × {valid, invalid, unauthorized, boundary}.
- Full **Request** + **Response** contract on every case.
- Error bodies (code, message, field-level errors) only when the spec defines them; otherwise `contract TBD`.

### Database (apply **`06-database-qa-rules.mdc`**)
- **Write** operations assert the resulting row(s): table, columns, values, timestamps.
- **Update** operations assert before + after state.
- **Delete** (soft vs hard) per spec.
- **Constraints**: NOT NULL, UNIQUE, FK — negative cases that should be rejected.
- **State transitions**: lifecycle columns (status, `deleted_at`) match the state machine.
- **Data retention / audit logs / events** — only when explicitly documented.

---

## Example — compact case (API + DB)

```markdown
### TC-API-011 — POST /auth/login rejects wrong password

| Field | Value |
|-------|-------|
| **Spec reference** | FR-AUTH-02, §4.1 |
| **Module / Layer** | API + DB |
| **Type** | Negative |
| **Priority** | P0 |
| **Actor / Role** | Registered user |
| **Preconditions** | User `alice@example.test` exists with known password `CorrectHorse!` |
| **Test data** | body = `{ "email": "alice@example.test", "password": "WrongPass1!" }` |
| **Steps** | 1. Send `POST /api/v1/auth/login` with the body above. <br>2. Query `sessions` table for `user_id = alice.id`. <br>3. Query `login_attempts` table. |
| **Expected results** | 1. HTTP 401; body `{"error":{"code":"invalid_credentials","message":"Invalid email or password."}}`; no `token` field; response time < 3 s. <br>2. No row inserted in `sessions` for this user in the last 10 s. <br>3. One new row in `login_attempts` with `success=false`, `ip=<client ip>`, timestamp within last 10 s (per §4.1 audit rule). |
| **Postconditions / cleanup** | Delete the new `login_attempts` row created by the test (or rely on test-data teardown). |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** pytest-API + DB assertion helper |
| **Notes / dependencies** | Chains with TC-API-010 (positive login). |

**Request**

| Attr | Value |
|------|-------|
| Method | POST |
| Path | `/api/v1/auth/login` |
| Headers | `Content-Type: application/json` |
| Body | `{"email":"alice@example.test","password":"WrongPass1!"}` |

**Data assertions**

| Table | Filter | Expected |
|-------|--------|----------|
| `sessions` | `user_id = :alice_id AND created_at > now() - interval '10 seconds'` | 0 rows |
| `login_attempts` | `user_id = :alice_id ORDER BY created_at DESC LIMIT 1` | `success = false`, `ip` matches client |
```

## Example — compact case (UI)

```markdown
### TC-UI-004 — Login form: password field enforces 8–64 char boundary

| Field | Value |
|-------|-------|
| **Spec reference** | FR-AUTH-05, §4.3 |
| **Module / Layer** | UI |
| **Type** | Boundary |
| **Priority** | P1 |
| **Actor / Role** | Guest |
| **Preconditions** | `/login` page loaded, no user logged in |
| **Test data** | 4a `A1!a` (4 chars, invalid) · 4b `A1!aaaaa` (8 chars, valid) · 4c `<64 chars>` (64, valid) · 4d `<65 chars>` (65, invalid) |
| **Steps** | 1. Enter email `alice@example.test`. <br>2. Enter each password from the matrix. <br>3. Click Sign in. |
| **Expected results** | 4a, 4d: inline error "Password must be 8–64 characters." (selector `data-testid="password-error"`), Sign-in button remains enabled, no network call. <br>4b, 4c: inline error hidden, `POST /api/v1/auth/login` fires. |
| **Postconditions / cleanup** | None |
| **Automation readiness** | `ToBeAutomated: Yes` · **Target layer:** Playwright |

**Selectors**

| Element | Selector |
|---------|----------|
| Email input | `data-testid="login-email"` |
| Password input | `data-testid="login-password"` |
| Submit button | `role=button[name="Sign in"]` |
| Inline error | `data-testid="password-error"` |
```

---

## Automation-readiness checklist (apply to every case)

A case is **automation-ready** when a Playwright / pytest / Appium engineer can write the script without re-reading the spec:

- [ ] Concrete **test data** (not "valid email" — actual string).
- [ ] **Selectors** for UI or **method + path + headers + body** for API or **table + filter + expected** for DB.
- [ ] **Deterministic** expected results (exact text, exact status, exact row count).
- [ ] **Preconditions** can be met by fixtures or API setup (no "ask the PM for test data").
- [ ] **Postconditions** describe cleanup so tests can run in any order.
- [ ] **`ToBeAutomated: No`** only when justified: captcha, unstable third-party, purely visual, one-off exploratory.

Cases that fail the checklist stay manual; mark them and record **why** in `Automation readiness`.

---

## Output layout (single TC file)

```
testcases/TC-<FEATURE>.md
├── Overview (feature summary, in-scope modules, actors)
├── Traceability matrix (Req ID → TC IDs)
├── Coverage matrix (module × dimension)
├── Cases grouped by module:
│   ├── UI
│   ├── API
│   ├── DB
│   ├── Integration
│   ├── Security
│   └── Performance
├── Sub-case matrices (for parameterized cases)
└── Gaps, assumptions-avoided, clarification questions
```

Update `testcases/TRACEABILITY.md` in the **same change** that adds the TC file.

---

## Hard don'ts

- No hallucinated error codes, field limits, roles, endpoints, or tables.
- No "verify the system works" / "check that it behaves correctly".
- No security or performance padding when NFRs are silent — flag as spec gap instead.
- No combined UI+API+DB case that asserts one outcome at the end — use an **Integration** case with ordered per-layer assertions.
- No duplicate cases; parameterize with sub-case IDs (5a, 5b, …) instead.
- No TC without a Spec reference.
- No delivery without the closing **Gaps / Clarifications** section.
