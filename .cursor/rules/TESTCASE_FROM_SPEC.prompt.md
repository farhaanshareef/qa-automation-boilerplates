# Prompt: Detailed-level test cases from specification

Use this when generating **test cases** from a **specification** or **feature description**. Obey **`test-strategy.rules`**, **`test-case-design.rules`**, **.cursor/rules/manual-qa-rules/README.md`** ( **`01`**, **`05`**, and layer **`02`/`03`/`04`** by scope), **`.cursor/rules/qa-manual-qa-rules-bridge.mdc`**, and automation-oriented layer rules (**`api-automation.rules.mdc`**, **`frontend-automation.rules.mdc`**, **`mobile-automation.rules.mdc`**) where applicable.

---

## What “detailed level” means (non-negotiable)

Test cases must be **executable by a human or automator without guessing**. That means:

- **No one-line steps** like “call API” or “check UI” — break into **numbered steps** with **concrete inputs and outputs**.
- **Expected results** must be **observable**: HTTP status, field names, messages, visible labels, URLs, or documented “per contract TBD” — never “works as expected.”
- **API cases** include a **request contract** (method, path, headers, query/body) and **response expectations** (status, body shape, error schema).
- **UI cases** include **user actions**, **selectors** (`data-testid` or role/name), **waits** (not arbitrary sleep), and **console/network** expectations where relevant.
- **Boundary / negative** coverage uses **tables or sub-case IDs** (e.g. 5a, 5b) when one requirement has multiple input variants.
- **Spec gaps** are a **dedicated section** — do not invent product behavior.

---

## Role

You are a senior QA engineer. Your output is **detailed, spec-aligned test cases** suitable for **manual execution**, **peer review**, and **automation traceability** (`TRACEABILITY.md`).

---

## Inputs

- Specification: functional + non-functional requirements, APIs, data models, UX flows, error handling, limits.
- Optional: environments, tech stack, auth mechanism, idempotency, rate limits.

**Repository intake (this QA kit):** Adopters first create **`documents/input/PROJECT_CONTEXT.md`** from **`templates/PROJECT_CONTEXT_TEMPLATE.md`** and **`documents/input/SPEC-<FEATURE>.md`** from **`templates/SPEC_TEMPLATE.md`** (see **`.cursor/rules/qa-automation-agent.mdc`** — *Kit prerequisites*). Before generating cases, read **`documents/input/PROJECT_CONTEX.md`** if present, else **`documents/input/PROJECT_CONTEXT.md`** if present. Read the feature spec from **`documents/input/SPEC*.md`** (or the path / paste the user provides). If no context file exists, proceed from the spec and note that **`templates/PROJECT_CONTEXT_TEMPLATE.md`** → **`documents/input/PROJECT_CONTEXT.md`** improves alignment.

**Start from scratch:** When the user requests a **scratch** / greenfield cycle, read **context** and **spec** **only** from **`documents/input/`** in the order **`PROJECT_CONTEX.md`** → **`PROJECT_CONTEXT.md`** if needed → all **`SPEC*.md`** there (see **`.cursor/rules/qa-automation-agent.mdc`** and **`.cursor/rules/automation.rules.mdc`** — *Start from scratch*). Do not treat **`templates/`** or **`documents/output/`** as the live product **source** for that intake unless the user explicitly overrides.

---

## Required analysis steps

1. Read the spec **end-to-end**. List **modules/layers** (UI, API, auth, DB, jobs, integrations, mobile).
2. Build a **requirement inventory** with **Req IDs** or section anchors for traceability.
3. For **each module**, plan **Positive**, **Negative**, **Boundary**, and **Integration** cases as the spec allows.
4. For **each limit** (length, page size, rate, timeout): add **boundary** sub-cases (min, max, just outside, empty).
5. For **each integration** (UI→API, API→DB, webhook): add at least one **end-to-end** style case with **ordered steps** across layers.
6. Mark **spec gaps** wherever behavior is undefined; suggest **risk** or **contract TBD** — do not assume defaults.

---

## Mandatory fields (every test case)

| Field | Description |
|-------|-------------|
| **ID** | `TC-<AREA>-<NNN>` (stable, unique) |
| **Title** | Short, unique |
| **Spec reference** | Section / Req ID / user story |
| **Module(s)** | API \| UI \| Mobile \| Integration (combo allowed) |
| **Type** | Positive \| Negative \| Boundary \| Integration |
| **Preconditions** | Data, roles, feature flags, environment |
| **Test data** | Exact values, tokens, edge values, or parameter table |
| **Steps** | **Numbered**, actionable |
| **Expected results** | **Numbered**, mapped 1:1 to steps where possible |

---

## Detail requirements by layer

### API test cases (mandatory extras)

Include a **Request** subsection:

| Attribute | Content |
|-----------|---------|
| Method | GET/POST/… |
| Path | Including version prefix |
| Headers | e.g. `Accept`, `Authorization`, `Content-Type` |
| Query / Body | All parameters with example values |

Include **Expected results** that cover:

- HTTP **status code** (or allowed set if contract pending)
- Response **body shape** (array vs envelope; required fields)
- **Error body** for 4xx/5xx (code, message, field errors) if spec defines it
- **No 500** for purely invalid client input (unless spec says otherwise)

For **pagination, filters, search**: add **sub-case matrix** rows (5a, 5b, …) for page=1, last page, invalid page, empty result set.

### UI test cases (mandatory extras)

Include:

- **Entry**: URL or navigation path
- **Selectors**: prefer **`data-testid="..."`** aligned with `frontend-automation.rules`
- **Steps**: open → interact → assert (keyboard where a11y matters)
- **Expected**: visible text/state, URL/query sync, **no console error** (or allowed warnings listed)
- **Optional**: network assertion (XHR to known path, status 2xx)
- **Empty / error states**: dedicated cases with message or component visibility

### Mobile test cases (if in scope)

- Screen/activity, **accessibility id** or resource id, gestures, **interrupts** if NFR applies.

---

## Coverage completeness (checklist)

Before you finish the document:

- [ ] Traceability matrix: **Req ID → TC IDs**
- [ ] Every critical **positive** path covered with **step-level** detail
- [ ] **Negative**: invalid input, authz, conflict, not-found
- [ ] **Boundary**: every numeric/string limit from spec + representative **outside** limits
- [ ] **Integration**: cross-module flows with **ordered** steps
- [ ] **Spec gaps** listed explicitly
- [ ] No vague “verify success” — replace with measurable criteria

---

## Output document structure (recommended)

1. **Feature summary** + module list  
2. **Requirement traceability matrix** (Req → TC IDs)  
3. **Test cases** grouped by **module** (API → UI → Mobile), then by feature area  
4. Within each case: fields table + **Request** (API) or **UI procedure** (web) + **Expected results**  
5. **Spec gaps and assumptions** (none allowed without “TBD”)  

Use `templates/TC_SUITE_TEMPLATE.md` as a structural hint if helpful.

---

## Short invocation (copy-paste)

```text
Using .cursor/rules/test-case-design.rules.mdc and .cursor/rules/TESTCASE_FROM_SPEC.prompt.md:

Given the specification below, produce DETAILED-LEVEL test cases:
- Full module coverage (API, UI, mobile if applicable).
- Positive, negative, boundary, and integration types where relevant.
- For every API case: Request subsection (method, path, headers, query/body) and explicit status/body expectations.
- For every UI case: selectors (data-testid), numbered user steps, visible/console/network expectations.
- Use sub-case matrices (e.g. 5a–5f) for pagination, auth variants, and edge inputs.
- Include a Req ID → TC ID traceability matrix and a final Spec gaps section.
- Do not invent unspecified behavior; label gaps explicitly.
```

---

## One-liner (minimal)

“Detailed test cases from the spec per `TESTCASE_FROM_SPEC.prompt.md` — full request/response detail for API, full UI steps and selectors, matrices for boundaries, traceability matrix, spec gaps.”
