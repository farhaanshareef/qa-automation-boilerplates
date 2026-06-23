# Prompt: Translate detailed test cases to automation

Use after **detailed test cases** exist (per **`test-case-design.rules`** and **.cursor/rules/manual-qa-rules/`** — **`01`**, **`05`**, layer **`02`/`03`/`04`** as used for that feature). Follow **`automation.rules`**, **`api-automation.rules`**, **`frontend-automation.rules`**, and **`mobile-automation.rules`** as applicable.

---

## Inputs

1. **Test case document(s)** — each case has: ID, title, spec reference, module(s), type (Positive / Negative / Boundary / Integration), preconditions, steps, expected results, test data.
2. **Tech stack** — e.g. pytest + requests (API), Playwright (web), Appium (mobile).
3. **Repository layout** — where clients, pages, and tests live.

**Repository intake (this QA kit):** Intake is prepared per **`.cursor/rules/qa-automation-agent.mdc`** — *Kit prerequisites* (`templates/` → **`documents/input/`**). Before implementing, read **`documents/input/PROJECT_CONTEX.md`** if present, else **`documents/input/PROJECT_CONTEXT.md`** if present. Re-read or align with **`documents/input/SPEC*.md`** when automation must match named endpoints, URLs, or roles from the PM spec. Route UI / mobile / API work by context **§2** using **`.cursor/skills/qa-playwright-automation`**, **`qa-appium-automation`**, or **`qa-api-automation`** as applicable.

**Start from scratch:** When the user requests a **scratch** / greenfield cycle, read **context** and **spec** **only** from **`documents/input/`** in the order **`PROJECT_CONTEX.md`** → **`PROJECT_CONTEXT.md`** if needed → all **`SPEC*.md`** there (see **`.cursor/rules/qa-automation-agent.mdc`** and **`.cursor/rules/automation.rules.mdc`** — *Start from scratch*). Do not treat **`templates/`** or **`documents/output/`** as the live product **source** for that intake unless the user explicitly overrides.

---

## Translation rules

| Test case property | Automation action |
|--------------------|-------------------|
| **Module = API** | Implement HTTP call via shared client; assert status, body, schema; use mocks or env `API_URL`. |
| **Module = UI** | Implement via Page Object + locators; assert visible text, URL, state; `data-testid` preferred. |
| **Module = Mobile** | Screen object + gestures; assert element state / navigation. |
| **Type = Integration** | Chain layers (e.g. UI → API) or use API + DB verification if available; tag as `@integration` or folder `tests/integration/`. |
| **Boundary / Negative** | Same structure as positive; use parameterized inputs for edge values; never skip assertions “because negative.” |

---

## Steps for the agent

1. Read all test cases and build a **matrix**: `TC-ID → layer → file::test_name`.
2. Group cases that share steps into **parameterized** tests; keep **one TC-ID list** in the docstring or parameter metadata.
3. Implement **Arrange / Act / Assert** for each automated test; copy **expected results** into assertions (numeric tolerance, substring, status codes per contract).
4. Add **TC-ID** in:
   - Python: module docstring or `pytest.mark.parametrize` id / marker
   - TypeScript: `test('TC-XXX-001: title', ...)` or `test.info().annotations`
5. Update **`testcases/TRACEABILITY.md`** (or create rows) for every automated case.
6. Mark **manual-only** rows with reason if not automated in this pass.

---

## Output expected from the agent

- New or updated test files (API / UI / mobile)
- Updated **TRACEABILITY** table
- Short **implementation notes** for any case deferred (flaky area, missing API contract, etc.)

---

## Copy-paste invocation

“Detailed test cases are in [path or pasted below]. Translate them to automation per `automation.rules`: implement API/UI/mobile tests with Arrange-Act-Assert, reference each **Test Case ID** in test names or docstrings, mirror expected results in assertions, update `testcases/TRACEABILITY.md`, and list any cases left manual-only with reasons.”
