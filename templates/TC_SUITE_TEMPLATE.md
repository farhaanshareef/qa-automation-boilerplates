# Test suite: <Feature / area>

**Spec reference:** <link or doc name, e.g. `documents/input/SPEC-<FEATURE>.md`>
**User story / epic:** <US-123 / EP-45>
**Owner:**
**Last updated:**
**Active project context:** <`documents/input/PROJECT_CONTEX.md` | `PROJECT_CONTEXT.md`>
**Primary QA surface (§2):** Web | Mobile | API | Mixed

---

## 1. Feature summary

<2–4 sentences. What does this feature do, for whom, and what layers does it touch?>

## 2. In-scope modules

- **UI:** <screens / components>
- **API:** <endpoints>
- **Database:** <tables / collections / state columns>
- **Integration:** <webhooks, external APIs, jobs>
- **Security:** <auth, roles, PII, payments — only if documented>
- **Performance:** <documented SLAs / NFRs — only if documented>

## 3. Actors / roles

| Role | Source (spec §) | Notes |
|------|-----------------|-------|
| Guest |  |  |
| User  |  |  |
| Admin |  |  |

---

## 4. Requirement traceability matrix

| Req ID | Description | Source (spec §) | TC IDs |
|--------|-------------|------------------|--------|
| FR-01  |  |  | TC-XXX-001, TC-XXX-002 |
| FR-02  |  |  | … |

## 5. Coverage matrix (module × dimension)

| Module | Positive | Negative | Boundary | Integration | Security | Performance |
|--------|----------|----------|----------|-------------|----------|-------------|
| UI: <screen>       |  |  |  |  |  |  |
| API: `METHOD /path`|  |  |  |  |  |  |
| DB: `<table>`      |  |  |  |  |  |  |

*Leave a cell blank only when the dimension does not apply; record the reason in §9 Gaps.*

---

## 6. Test cases

Group by module, then by dimension. One block per case — do not omit fields.

### TC-<AREA>-<NNN> — <Short title>

| Field | Value |
|-------|-------|
| **Spec reference** | FR-01, §3.2 (or User Story US-123, AC-2) |
| **Module / Layer** | UI \| API \| DB \| Mobile \| Integration |
| **Type** | Positive \| Negative \| Boundary \| Integration \| Security \| Performance |
| **Priority** | P0 \| P1 \| P2 \| P3 |
| **Actor / Role** | Guest \| User \| Admin \| Service |
| **Preconditions** | Accounts, seed data, feature flags, environment |
| **Test data** | Concrete values, edge values, payloads, or reference to a parameter table |
| **Steps** | 1. … <br>2. … <br>3. … |
| **Expected results** | 1. … <br>2. … (mapped 1:1 to steps where possible) |
| **Postconditions / cleanup** | Rows deleted, session revoked, state reset |
| **Automation readiness** | `ToBeAutomated: Yes \| No \| Partial` · **Target layer:** Playwright \| pytest-API \| Appium \| k6 · **Reason if No/Partial:** … |
| **Notes / dependencies** | Linked TCs (`Depends on: TC-API-010`), blocked-by TBD, known flakiness |

#### Layer-specific attachments

Attach the block(s) that match the case's module(s):

**API — Request**

| Attr | Value |
|------|-------|
| Method | GET \| POST \| PUT \| PATCH \| DELETE |
| Path | `/api/v1/…` |
| Headers | `Accept: application/json`, `Authorization: Bearer <token>`, … |
| Query | `?page=1&limit=20` |
| Body | ```json\n{ "field": "value" }\n``` |

**API — Response**

| Attr | Value |
|------|-------|
| Status | 200 \| 201 \| 400 \| 401 \| 403 \| 404 \| 409 \| 422 \| 500 |
| Body shape | ```json\n{ "id": "uuid", "field": "value" }\n``` |
| Error body | ```json\n{ "error": { "code": "…", "message": "…" } }\n``` (or `contract TBD`) |
| Response time | < <target> (only if NFR documented) |

**UI — Selectors**

| Element | Selector |
|---------|----------|
| <field> | `data-testid="…"` |
| <button> | `role=button[name="…"]` |

**UI — Visible assertions**

- URL: `/path?query=…`
- Text: `"…"` visible within <selector>
- State: element <selector> is `visible` / `hidden` / `disabled` / `focused`
- Network: `METHOD /api/v1/…` fires with status `2xx` (optional)
- Console: no errors (list allowed warnings if any)

**DB — Data assertions**

| Table / Collection | Filter | Expected |
|--------------------|--------|----------|
| `<table>` | `WHERE …` | <row count> rows; columns `<col>=<value>`, `<col>=<matcher>` |

**Mobile**

| Attr | Value |
|------|-------|
| Platform | iOS \| Android \| Both |
| Screen / activity | `<name>` |
| Accessibility id / resource id | `<id>` |
| Gestures | tap / long-press / swipe / scroll |

**Security (when Type includes Security)**

| Attr | Value |
|------|-------|
| Attack class | AuthN \| AuthZ \| IDOR \| Injection (SQL/XSS/…) \| Sensitive-data exposure \| Transport |
| Payload / role / token | Concrete value |
| Expected rejection | Status / UI / DB outcome |

**Performance (when Type includes Performance)**

| Attr | Value |
|------|-------|
| Metric | wall-clock \| TTFB \| p95 latency \| throughput \| payload size |
| Target | <value> <unit> |
| Sample size / aggregation | single / avg of N / p95 of N |
| Tool / layer | HTTP client timer \| browser timing API \| APM \| k6 / Locust |
| Environment | dev \| staging \| perf-only |

#### Parameter table (for sub-cases 5a, 5b, …)

Use when one logical case has many input variants:

| Sub-ID | Input | Expected status | Expected message | Expected DB state |
|--------|-------|------------------|------------------|-------------------|
| 5a | <value> | 200 | — | 1 row in `<table>` |
| 5b | <value> | 422 | `"<message>"` | 0 rows |

---

## 7. Integration / user journeys

For multi-layer flows (UI → API → DB, API → webhook → email), author one TC per journey with ordered steps that name the layer and its observable outcome.

---

## 8. Role × endpoint authorization matrix (security)

*(Generate when auth/authorization is in scope — `07-security-qa-rules.mdc`.)*

| Endpoint / screen | Guest | User | Admin | Service | Notes / TC IDs |
|-------------------|-------|------|-------|---------|----------------|
| `METHOD /path` | 401 | 200 | 200 | 200 | TC-SEC-001..004 |

---

## 9. Gaps, assumptions-avoided, clarifications

Close every TC file with this section, per **`.cursor/rules/manual-qa-rules/05-output-review-rules.mdc`**.

- **Missing information:** <items the spec does not define>
- **Ambiguities:** <wording open to interpretation>
- **Blocked / untestable scenarios:** <no environment, no test data, no hooks>
- **Assumptions avoided:** <assumptions I refused to make and why>
- **Clarification questions:** <numbered list for the product / spec owner>

---

*After automation: update **`testcases/TRACEABILITY.md`** with `TC-ID | Spec reference | Module | Automation path | ToBeAutomated`.*
