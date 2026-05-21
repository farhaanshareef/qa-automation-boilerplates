"""One-off generator: QA framework improvement roadmap -> DOCX."""
from __future__ import annotations

from pathlib import Path

from docx import Document
from docx.shared import Pt
from docx.enum.text import WD_LINE_SPACING


def add_numbered_paragraph(doc: Document, text: str) -> None:
    p = doc.add_paragraph(text, style="List Number")


def add_bullet_paragraph(doc: Document, text: str) -> None:
    doc.add_paragraph(text, style="List Bullet")


def main() -> None:
    out = Path(__file__).resolve().parent / "QA_AUTOMATION_FRAMEWORK_ROADMAP.docx"
    doc = Document()
    style = doc.styles["Normal"]
    style.font.name = "Calibri"
    style.font.size = Pt(11)
    style.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE

    doc.add_heading("QA automation framework — improvement roadmap", level=0)
    doc.add_paragraph(
        "Compiled backlog: CI/CD, test tagging, coverage gates, environments, "
        "contract and security testing, reporting, mobile/UI depth, Cursor skills, and "
        "agent behavior (spec handoff, prerequisites, reuse, sequential stability). "
        "Execute slice by slice; phases are ordered to reduce rework."
    )

    doc.add_heading("Phase 0 — Baseline and ownership", level=1)
    add_numbered_paragraph(doc, "Confirm repository root used in CI and documentation (folder containing automation/ and prompts/).")
    add_numbered_paragraph(doc, "Decide pipeline gates: smoke-only vs full suite on every PR; whether code coverage % is required in addition to TC/traceability reports.")
    add_numbered_paragraph(doc, "List target environments (e.g. local mock, dev API, QA, staging).")

    doc.add_heading("Phase 1 — CI/CD on every pull request", level=1)
    add_numbered_paragraph(doc, "Add a pipeline definition (e.g. .github/workflows/qa.yml) for your host (GitHub, Azure DevOps, GitLab, etc.).")
    add_numbered_paragraph(doc, "Steps: checkout; install Python and Node with dependency caching.")
    add_numbered_paragraph(doc, "API: pip install -r automation/backend/requirements.txt; run pytest on automation/backend/tests.")
    add_numbered_paragraph(doc, "Frontend: npm ci in automation/frontend; npx playwright install --with-deps chromium; npx playwright test.")
    add_numbered_paragraph(doc, "Optional on PR: skip or keep mobile tests skipped unless Appium and secrets exist.")
    add_numbered_paragraph(doc, "Fail the job on non-zero test exit codes.")
    add_numbered_paragraph(doc, "Upload artifacts: automation/reports/, automation/backend/logs/, Playwright test-results/ and reports.")

    doc.add_heading("Phase 2 — Test tagging (smoke, regression, integration)", level=1)
    add_numbered_paragraph(doc, "Register pytest markers in automation/backend/pytest.ini (e.g. smoke, regression, integration, slow); optionally strict on unknown markers.")
    add_numbered_paragraph(doc, "Annotate tests with @pytest.mark.smoke (and other markers) consistently.")
    add_numbered_paragraph(doc, "CI: PR job runs pytest -m smoke; scheduled job runs full suite or -m \"not slow\".")
    add_numbered_paragraph(doc, "Playwright: use projects or grep tags (e.g. @smoke); add npm scripts for smoke vs regression.")

    doc.add_heading("Phase 3 — Coverage and quality gates", level=1)
    add_numbered_paragraph(doc, "API: add pytest-cov; target packages under test (e.g. clients); set --cov-fail-under in CI.")
    add_numbered_paragraph(doc, "Keep two meanings of coverage: TC/traceability (automation/reports/COVERAGE_REPORT.md) vs line coverage (CI metric).")
    add_numbered_paragraph(doc, "Tighten assertions where tests accept too many outcomes; align status and body with each test case ID.")
    add_numbered_paragraph(doc, "Use and extend automation/backend/utils/assertions.py for consistent status and error checks.")

    doc.add_heading("Phase 4 — Test environment strategy (Dev / QA / Staging)", level=1)
    add_numbered_paragraph(doc, "Add documents/input/ENVIRONMENTS.md: URLs, auth, data rules, smoke-only vs destructive tests, owners.")
    add_numbered_paragraph(doc, "Extend env configuration: e.g. TEST_ENV mapping to API_URL and BASE_URL (or document CI variables per environment).")
    add_numbered_paragraph(doc, "CI: use GitHub Environments (or equivalent) so secrets and URLs differ per dev/qa/staging without committing credentials.")
    add_numbered_paragraph(doc, "Optional: settings or fixture helper that reads TEST_ENV and returns base URLs.")

    doc.add_heading("Phase 5 — Mocking and contract testing", level=1)
    add_numbered_paragraph(doc, "Mocks: keep responses (or pytest-httpserver / WireMock); document which HTTP boundaries are mocked vs real third parties.")
    add_numbered_paragraph(doc, "Contract (JSON Schema): add jsonschema (or equivalent); validate responses against automation/backend/schemas/ in tests.")
    add_numbered_paragraph(doc, "Cross-team APIs: consider Pact — consumer tests here, provider verification in the API repository CI.")
    add_numbered_paragraph(doc, "Integration: add a small pytest.mark.integration suite hitting real API_URL when configured; skip by default on PR if no stable endpoint.")

    doc.add_heading("Phase 6 — Security (OWASP-oriented, staged)", level=1)
    add_numbered_paragraph(doc, "Dependencies: Dependabot or Renovate; npm audit / pip-audit in CI (report or fail on critical).")
    add_numbered_paragraph(doc, "SAST on application code: Bandit or Ruff (Python); Semgrep with OWASP-oriented rules on the application repository.")
    add_numbered_paragraph(doc, "Targeted tests: authorization (IDOR), JWT edge cases, input validation against staging where applicable.")
    add_numbered_paragraph(doc, "DAST: scheduled OWASP ZAP Baseline (or similar) against staging; typically not every PR.")

    doc.add_heading("Phase 7 — Reporting and operability", level=1)
    add_numbered_paragraph(doc, "Emit JUnit XML from pytest (--junitxml) and from Playwright if required by dashboards.")
    add_numbered_paragraph(doc, "Tune Playwright retries and trace capture for CI vs local development.")
    add_numbered_paragraph(doc, "Define flaky-test policy: quarantine process; optional limited retries for smoke only.")

    doc.add_heading("Phase 8 — Mobile and UI depth (as needed)", level=1)
    add_numbered_paragraph(doc, "Mobile: expand beyond environment smoke when Appium and application builds exist; document RUN_APPIUM and APPIUM_URL in CI.")
    add_numbered_paragraph(doc, "UI: add flows against real BASE_URL when the application exists; optionally keep setContent-based demos for fast PR checks.")

    doc.add_heading("Phase 9 — Cursor kit ergonomics (skills and rules)", level=1)
    add_numbered_paragraph(doc, "Add .cursor/skills/<skill-name>/SKILL.md for recurring workflows (full pipeline, API-only run, CI troubleshooting).")
    add_numbered_paragraph(doc, "Keep .cursor/rules/ for short always-on conventions; link to AGENTS.md and rules/ to avoid duplicating long playbooks.")
    add_numbered_paragraph(doc, "Optional: automation/README.md with commands, CI overview, and environment matrix for quick onboarding.")
    add_numbered_paragraph(doc, "Agent-behavior bullets from Phase 10 are merged into .cursor/rules/qa-automation-agent.mdc; split by globs into additional .mdc files only if rules grow large or conflict.")

    doc.add_heading(
        "Phase 10 — Agent behavior, prerequisites, and reuse (Vital-style rules, stack-adapted)",
        level=1,
    )
    doc.add_paragraph(
        "Principles adapted from project-rules.mdc (spec-in, device verification, no duplicate work). "
        "Map Maestro-specific items to this kit: pytest, Playwright, Appium, markdown/TRACEABILITY — not the Vital folder tree unless you adopt that stack. "
        "Core items below are reflected in .cursor/rules/qa-automation-agent.mdc (always-apply rule)."
    )
    add_numbered_paragraph(
        doc,
        "Specification-first handoff: state in rules that the user supplies the spec (or TC doc); the agent owns folder layout under testcases/, automation/, "
        "and documents/input/ + documents/output/ — users should not need to invent paths for standard deliverables.",
    )
    add_numbered_paragraph(
        doc,
        "Prerequisites gate: before automating a new feature or suite, ask once for accounts, roles, seeded data, build flavor, feature flags, or target env — "
        "or the user confirms none; record in documents/input/PREREQUISITES-<module>-<feature>.md (optional template).",
    )
    add_numbered_paragraph(
        doc,
        "Search before add: search testcases/, TRACEABILITY.md, and automation/** for existing TC-IDs and tests; extend clients, POMs, and shared helpers "
        "instead of duplicating the same scenario.",
    )
    add_numbered_paragraph(
        doc,
        "Resolve ambiguity on the real system: for UI/mobile, prefer running against real BASE_URL or device to capture locators and behavior; for API, use "
        "contract docs or a real env when the spec is unclear — keep spec gaps documented per existing rules.",
    )
    add_numbered_paragraph(
        doc,
        "Form and login hygiene (Playwright/Appium): clear fields before fill when sessions may retain text; document in frontend/mobile automation rules.",
    )
    add_numbered_paragraph(
        doc,
        "Sequential discipline: align with automation/integration/cli/execute.cjs (run via `npm run testrail:execute`) — one clear outcome per case in logs; avoid parallel runs that obscure per-TC-ID results in CI smoke.",
    )
    add_numbered_paragraph(
        doc,
        "Stability policy: optionally require N consecutive local passes after material changes for flaky layers; in CI prefer explicit retries policy and quarantine "
        "instead of unbounded re-runs.",
    )
    add_numbered_paragraph(
        doc,
        "Suite vs single tests: do not introduce long chained Playwright or mobile suites until individual tests (or marked smoke nodes) are stable; document suite "
        "order (teardown flows last, shared UI state, fragility) and prerequisites for chained runs.",
    )
    add_numbered_paragraph(
        doc,
        "Failure loop: fix automation and re-run; if still failing, re-verify against app/API, then update manual cases (testcases/) or automation only — keep "
        "TRACEABILITY.md in sync.",
    )
    add_numbered_paragraph(
        doc,
        "Screen or module focus: for large UI work, complete one screen or module before starting the next; optionally pause for user confirmation before the next area.",
    )
    add_numbered_paragraph(
        doc,
        "Single source of config: centralize URLs, timeouts, and tokens in automation/backend/settings.py, Playwright config, and shared env.example — no scattered magic strings in tests.",
    )
    add_numbered_paragraph(
        doc,
        "Optional Maestro parity: if the team standardizes on Maestro for mobile, add a skill linking device UDID selection, Objects/Pages/Test layout, and run-scripts — "
        "otherwise keep Appium/pytest patterns only.",
    )

    doc.add_heading("Suggested minimal execution order", level=1)
    doc.add_paragraph("Run in this order for fastest value:")
    add_bullet_paragraph(doc, "Phase 1 (CI) and Phase 2 (smoke on PR).")
    add_bullet_paragraph(doc, "Phase 3 (coverage threshold and stronger assertions).")
    add_bullet_paragraph(doc, "Phase 4 (environment documentation and CI secrets).")
    add_bullet_paragraph(doc, "Phase 10 (agent rules: prerequisites, search-before-add, failure loop) in parallel with Phase 9 — low cost, high clarity.")
    add_bullet_paragraph(doc, "Phase 5 (JSON Schema in API tests; add Pact if needed).")
    add_bullet_paragraph(doc, "Phase 6 (dependency audit and SAST; then scheduled ZAP on staging).")
    add_bullet_paragraph(doc, "Phases 7–9 as polish and team scale-up; extend Phase 10 into skills for mobile/device flows if needed.")

    doc.add_paragraph("")
    p = doc.add_paragraph()
    p.add_run("Generated from export_roadmap_docx.py — regenerate after editing the script.").italic = True

    doc.save(out)
    print(out)


if __name__ == "__main__":
    main()
