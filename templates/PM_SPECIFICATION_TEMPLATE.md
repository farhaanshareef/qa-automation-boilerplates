# PM / Product specification — template for QA Kit

**How to use:** Copy this file → rename to `SPEC-<FEATURE>.md` → replace every `[ bracket ]` section → save under **`documents/input/`** (or paste into Cursor) and say: *“Use this spec: generate manual table + `testcases/TC-<FEATURE>.md` + automation per .cursor/rules/qa-automation-agent.mdc.”*

**Project-wide context (stack, envs, glossary):** maintain **`documents/input/PROJECT_CONTEXT.md`** using **`templates/PROJECT_CONTEXT_TEMPLATE.md`** so the agent does not re-ask stable project facts. Fill **§2 Primary QA automation surface** (`Web` / `Mobile` / `API` / `Mixed`) so the agent routes automation to Playwright, Appium, or pytest API accordingly.

---

## Document control

| Field | Value |
|--------|--------|
| **Feature / initiative** | [e.g. Checkout — guest pay] |
| **Version** | [e.g. 1.2] |
| **Author / PM** | [Name] |
| **Date** | [YYYY-MM-DD] |
| **Related tickets** | [JIRA-123, JIRA-124] (optional, improves traceability) |

---

## 1. Executive summary

**Problem / goal:**  
[What user pain or business outcome does this solve?]

**Primary users / roles:**  
[e.g. Registered customer, Guest, Admin — list each]

**In scope:**  
[Bullet list]

**Out of scope (explicit):**  
[Bullet list — QA will not write cases for these unless you add them later]

---

## 2. User stories & acceptance criteria

*Each story should be testable. Prefer numbered acceptance criteria (AC) so TCs can cite `US-01 AC-3`.*

### US-01 — [Short title]

**As a** [role], **I want** [capability], **so that** [benefit].

**Acceptance criteria**

1. [Measurable outcome — e.g. “Success message visible within 2s of submit”]
2. […]
3. […]

**Edge / negative (if known):**  
[e.g. “Expired card shows error X” — or write “TBD” to trigger Clarification Needed]

---

### US-02 — [Next story]

[Repeat structure]

---

## 3. User flows (step-by-step)

*Numbered flows help UI/API integration cases.*

### Flow A — [Name, e.g. Happy path purchase]

| Step | Actor | Action | System response (expected) |
|------|--------|--------|------------------------------|
| 1 | User | [action] | [visible state / API result] |
| 2 | … | … | … |

### Flow B — [Name, e.g. Cancel mid-flow]

| Step | Actor | Action | System response (expected) |
|------|--------|--------|------------------------------|
| 1 | … | … | … |

---

## 4. Business rules & validations

*Boundary and negative cases come from here — fill limits explicitly to avoid “Clarification Needed”.*

| Rule ID | Description | Valid / invalid examples | Error message or code (if defined) |
|---------|-------------|---------------------------|-------------------------------------|
| BR-01 | [e.g. Email format] | valid: `a@b.co` invalid: `no-at` | [exact copy or “TBD”] |
| BR-02 | [e.g. Cart max items] | max: 50, boundary: 49, 50, 51 | […] |

---

## 5. Surfaces & technical touchpoints

Check all that apply and **name endpoints or screens**.

- [ ] **Web UI** — main URLs or areas: [e.g. `/checkout`]
- [ ] **REST API** — base path / version: [e.g. `/v1/orders`]
- [ ] **Mobile** — platforms: [iOS / Android], deep links if any: […]
- [ ] **Auth** — mechanism: [JWT / session / OAuth], roles: [list]
- [ ] **Third parties** — [payment gateway, maps, SMS — mock vs live in QA?]
- [ ] **Background jobs** — [webhooks, emails — how to verify in QA?]

---

## 6. API contract summary (if applicable)

| Method | Path | Auth | Request (shape) | Success | Errors (status + condition) |
|--------|------|------|-----------------|---------|-----------------------------|
| POST | `/v1/...` | Bearer | `{ "field": "..." }` | `201` + body shape | `400` validation, `401` … |

*Attach OpenAPI link or paste schema if available.*

---

## 7. Data & test prerequisites

| Item | Detail |
|------|--------|
| **Seeded data** | [accounts, SKUs, flags that must exist in QA] |
| **Feature flags** | [flag name → on/off for this release] |
| **Environments** | [Dev URL / QA URL — non-secret] |
| **Secrets** | [Do not paste secrets — say “QA vault: key X” or “agent will ask”] |

---

## 8. Non-functional requirements (optional)

| Area | Requirement |
|------|----------------|
| Performance | [e.g. p95 under 500ms for GET …] |
| Security | [PII handling, authZ rules] |
| Accessibility | [WCAG target, critical paths] |

---

## 9. Open questions & decisions

*Anything still TBD — QA will mirror these as **Clarification Needed** until resolved.*

| Topic | Status | Owner | Target date |
|-------|--------|-------|----------------|
| [e.g. Refund policy after 24h] | Open | PM | |

---

## 10. Paste checklist (for Cursor)

When you send this spec to the agent, include one line:

- [ ] **Generate:** manual summary table + `testcases/TC-<FEATURE>.md` + update `TRACEABILITY.md`
- [ ] **Generate automation** under `automation/` (API / Playwright / mobile as applicable)
- [ ] **Run full pipeline** (`automation/scripts/run_sequential_and_report.py`) — only if your environment is ready

**Feature folder / naming:** `[e.g. TC-CHECKOUT.md]`

---

# Appendix A — Mini example (filled excerpt)

*Illustrates depth; delete when using as your real spec.*

**Feature:** Catalog search (sample)

**US-01 — Search by keyword**  
**As a** visitor, **I want** to search products by keyword, **so that** I can find items quickly.

**AC:** (1) Given products exist, when I type a valid keyword and submit, then I see a list of matching products. (2) When no match, I see an empty state message “No results”. (3) Search accepts 1–100 characters; 0 or 101+ characters show validation “Invalid search length”.

**BR sample:** Min length 1, max 100 (inclusive); trim leading/trailing spaces before query.

**API sample:** `GET /v1/products?search={q}&page=1` — `200` list; `400` if `q` invalid per BR.

---

*Template version: 1.0 — aligned with `.cursor/rules/qa-automation-agent.mdc` (Senior QA Automation Lead workflow).*
