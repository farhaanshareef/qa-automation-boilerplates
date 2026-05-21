---
name: sonar-cloud-skill
description: >-
  Authors and reviews automation code so it passes the SonarCloud Quality Gate
  defined in .cursor/rules/sonar-cloud.rules.mdc. Owns the clean-code, coverage,
  and sonar-project.properties layer for this kit; defers test authoring to
  qa-api-automation, qa-playwright-automation, and qa-appium-automation. Use
  when the user asks for SonarCloud setup, Sonar quality gate failures,
  sonar-project.properties, coverage thresholds, code smells / cognitive
  complexity / duplication / security hotspots in automation code, or
  CI-blocking Sonar findings.
---

# SonarCloud-compliant automation — this repository

This skill enforces the **SonarCloud Quality Gate** for code under **`automation/`**. It is the *quality / static-analysis layer*; it does **not** redefine how to author tests — for that, use the per-layer skills.

## When to use this skill

Invoke this skill (read this file, then act) when the user asks any of:

- "Add SonarCloud to this kit / set up `sonar-project.properties`."
- "The Sonar gate failed on PR #N — fix the findings."
- "Why is duplication / coverage / cognitive complexity flagged on this file?"
- "Refactor this client / page object / helper to satisfy Sonar."
- "Wire up coverage reports for the API / Playwright / Mobile layer."

If the user is asking how to **write** an API test, a Playwright spec, or an Appium screen, hand off to the matching skill below and apply this skill's checks afterwards.

## Sister skills (defer to these for authoring)

| Surface | Skill | Path |
|---|---|---|
| API (pytest) | `qa-api-automation` | `.cursor/skills/qa-api-automation/SKILL.md` |
| Web UI (Playwright/TS) | `qa-playwright-automation` | `.cursor/skills/qa-playwright-automation/SKILL.md` |
| Mobile (Appium-Python) | `qa-appium-automation` | `.cursor/skills/qa-appium-automation/SKILL.md` |
| Manual TC authoring | `qa-manual-testcase-authoring` | `.cursor/skills/qa-manual-testcase-authoring/SKILL.md` |
| Test plans / reporting | `qa-test-plan-and-reporting` | `.cursor/skills/qa-test-plan-and-reporting/SKILL.md` |

## Authoritative rules (must follow, do not duplicate)

1. **`.cursor/rules/sonar-cloud.rules.mdc`** — the gate, coverage targets, exclusions, `sonar-project.properties` template. **This skill exists to apply that rule file.**
2. **`.cursor/rules/secrets-and-env.rules.mdc`** — no literal credentials / tokens / base URLs. Sonar findings about hardcoded values must be fixed by moving the value to `.env` + the typed accessor, **never** by suppressing.
3. **`.cursor/rules/automation-architecture.rules.mdc`** — layered locators / data / actions, Type/Module/Feature folders, TC-ID traceability. Refactors triggered by Sonar must keep this layering.
4. **`.cursor/rules/automation.rules.mdc`** + per-layer rules (`api-automation.rules.mdc`, `frontend-automation.rules.mdc`, `mobile-automation.rules.mdc`).

## Repository layout this skill operates on

```text
automation/
├── api/
│   ├── clients/         # Sonar: must have ≥80% new-code coverage
│   ├── payloads/        # data only — duplication exclusion
│   ├── schemas/
│   ├── utils/           # Sonar: covered
│   ├── tests/           # Sonar: coverage-excluded
│   ├── settings.py      # typed env accessor (no literals)
│   └── conftest.py
├── frontend/
│   ├── pages/           # Sonar: covered
│   ├── locators/        # data only — duplication exclusion
│   ├── utils/           # Sonar: covered
│   ├── tests/           # Sonar: coverage-excluded
│   └── playwright.config.ts
├── mobile/
│   ├── screens/         # Sonar: covered
│   ├── locators/        # data only — duplication exclusion
│   ├── utils/           # Sonar: covered
│   ├── tests/           # Sonar: coverage-excluded
│   └── settings.py
├── shared/              # Sonar: covered (cross-suite config / clients)
├── scripts/             # orchestrator (automation/integration/cli/execute.cjs (run via `npm run testrail:execute`))
└── reports/             # generated — fully excluded from Sonar
```

There is **no** `src/` or top-level `tests/` in this kit — do **not** generate `sonar.sources=src` snippets.

## Mandatory clean-code skills (apply on every change)

These mirror `sonar-cloud.rules.mdc` §3 in skill form:

1. **Generate the unit / integration test alongside the helper** when adding a new public method to `clients/`, `pages/`, `screens/`, `utils/`, or `shared/`. Do not ship an uncovered public surface.
2. **Keep functions small** — target ≤ 25 lines, cyclomatic complexity ≤ 10, cognitive complexity ≤ 15. Split into helpers before Sonar flags.
3. **Single responsibility** per function — clients do HTTP, page objects expose actions, utils are pure helpers. No business logic inside locators.
4. **Avoid nested loops / nested `if`** beyond 3 levels — refactor with early returns or table-driven dispatch.
5. **Extract reusable logic.** If the same 3+ lines appear twice, lift to `utils/` or a shared helper, parameterized.
6. **Type hints** (Python) / **explicit TS types** on every public function, return value, and parameter. Internal locals can rely on inference.
7. **Structured logging**, not `print` / `console.log`. Use `logging.getLogger(__name__)` (Python) or the kit's existing TS logger.
8. **Meaningful exception handling** — never `except Exception:` / `catch (e)` without re-raise, narrowing, or an explicit assertion that converts the failure into a test signal.
9. **Constants over magic values** — timeouts, retry counts, status codes, page sizes go in `automation/<layer>/settings.py` or a module-level `CONSTANTS` block, not inline in tests.
10. **Reusable API clients, page objects, screen objects, fixtures** — duplication of these is a Sonar finding **and** a kit-architecture violation.
11. **Coverage shape per surface:** positive + negative + boundary + integration cases (mirrors `manual-qa-rules/01` and `09`). Sonar coverage is satisfied as a side-effect of correct test-design coverage.
12. **Deterministic execution** — no `sleep(...)`-based synchronization, no flaky time-of-day assertions; defer to the per-layer skill for the wait helper to use.
13. **Readable assertions** — one observable expectation per assertion, with a message that names what was expected vs got (also helps `reporting.rules.mdc`).
14. **TC-ID tag on every test** — pytest marker / docstring / Playwright title. Sonar will not catch this; the kit's `TRACEABILITY.md` review will.

## Workflow when the user asks "make this Sonar-compliant"

1. **Read** `.cursor/rules/sonar-cloud.rules.mdc` and the relevant per-layer rule (`api-automation.rules.mdc`, etc.).
2. **Locate** the offending file(s) and identify which §3 invariant is violated.
3. **Refactor in place**, preserving the layered architecture:
   - Hardcoded credential / URL → move to `.env` + `automation/<layer>/settings.py` / `utils/env.ts`.
   - Duplicated selector / locator → move to `automation/frontend/locators/<module>.ts` or `automation/mobile/locators/<module>.py`.
   - Duplicated payload → move to `automation/backend/payloads/<surface>_payloads.py` or `parametrize` dataset.
   - Magic value → named constant in `settings.py` or module-level `CONSTANTS`.
   - Cognitive complexity → split into helpers under `utils/`.
   - Broad `except` → narrow, or remove and let pytest / Playwright surface the real error.
   - Bare `print` → structured logger.
4. **Add or extend the unit test** for the touched helper if coverage on new code in §1 row 7 of the rule would drop below 80 %.
5. **Run the layer's coverage command** from `sonar-cloud.rules.mdc` §5 and confirm the report path matches `sonar-project.properties`.
6. **Run the orchestrator** (`npm run testrail:execute (see automation/integration/cli/execute.cjs)`, per `execution.rules.mdc`) so the standard artifacts (`pytest-api-report.html`, `playwright-html/`, `last_run.json`) exist before CI runs `sonar-scanner`.
7. **Update `testcases/TRACEABILITY.md`** if any test was renamed or added.
8. **Summarize** the change for the human reviewer: which Sonar findings were resolved, what was refactored, and any remaining gaps (`Clarification Needed` style).

## Workflow when the user asks "set up SonarCloud for this kit"

1. Drop the canonical **`sonar-project.properties`** at the repo root using the template in `sonar-cloud.rules.mdc` §4 (replace `sonar.projectKey` / `sonar.organization` only).
2. Wire **per-layer coverage** commands (`sonar-cloud.rules.mdc` §5) into `npm run testrail:execute (see automation/integration/cli/execute.cjs)` so they run as part of the standard orchestrator path — coverage artifacts must exist *before* `sonar-scanner` runs.
3. Add a **CI step** that runs `sonar-scanner` after the orchestrator, reading `SONAR_TOKEN` and `SONAR_HOST_URL` from CI secrets (per `secrets-and-env.rules.mdc` — never commit them, never write them to `automation/reports/`).
4. Verify exclusions: `documents/`, `templates/`, `testcases/`, `automation/reports/`, `automation/**/logs/`, `playwright-report/`, `playwright-html/`, `node_modules/`, `.venv/`. Anything generated or vendored must be excluded from analysis, not just from coverage.
5. **Do not** invent a `src/` or top-level `tests/` to satisfy a stock Sonar example — adapt the example to this kit's `automation/` layout.

## Cursor prompt (paste into chat for ad-hoc Sonar pass)

```text
Apply .cursor/rules/sonar-cloud.rules.mdc to the changes in this PR.

For every file in the diff under automation/:
1. Identify Sonar findings against §3 of the rule (duplication, complexity,
   bare except, print / console.log, hardcoded secrets / base URLs, magic
   values, missing types).
2. Fix in place by refactoring into the correct layer (clients / pages /
   screens / locators / utils / payloads / settings) — never by suppressing.
3. Add or extend unit coverage for any helper / client / page-object public
   method touched, so new-code coverage in §1 stays ≥ 80 % on the
   covered paths in §2 of the rule.
4. Confirm no literal credential, token, API key, or base URL was added —
   defer to .cursor/rules/secrets-and-env.rules.mdc on any finding.
5. Confirm every new or renamed test carries a TC-ID and is in
   testcases/TRACEABILITY.md.
6. Report the diff as: findings resolved, refactors performed, coverage
   delta per layer, and any Clarification Needed items.
```

## Hard "won't do"

- Will **not** add `// NOSONAR` / `# noqa` to silence findings without a linked ticket and a one-line justification in the same change.
- Will **not** lower the thresholds in `sonar-project.properties` to make a red gate green.
- Will **not** exclude a real source path (`automation/backend/clients/**`, `automation/frontend/pages/**`, etc.) from analysis to dodge findings.
- Will **not** commit `SONAR_TOKEN`, `.env`, or any secret value — that's `secrets-and-env.rules.mdc` territory and a hard fail.
- Will **not** invent a `src/` or generic `tests/` folder; this kit ships under `automation/`.
