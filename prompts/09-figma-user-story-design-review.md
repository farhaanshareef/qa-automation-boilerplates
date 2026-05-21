# Figma × user-story design-gap review — copy-paste prompt

**Use this** when you want the agent to read a user story (with acceptance criteria) and a Figma design, then produce a structured **gap analysis** under `documents/output/Design Review/<FEATURE>_DESIGN_GAP_REVIEW.md`.

This prompt activates:

- Skill — **`.cursor/skills/qa-figma-user-story-review/SKILL.md`** (the *how-to*).
- Rule — **`.cursor/rules/figma-user-story-review.rules.mdc`** (the *what / non-negotiables*).
- MCP — **`plugin-figma-figma`** (`get_design_context`, `get_screenshot`, `get_metadata`, `get_figjam`).
- Manual-QA discipline — **`.cursor/rules/manual-qa-rules/01-global-qa-rules.mdc`** + **`05-output-review-rules.mdc`** + **`03-frontend-qa-rules.mdc`**.

The output is **upstream of testcase authoring**. Approved High-confidence gaps later become `testcases/TC-<FEATURE>.md` rows via the **`qa-manual-testcase-authoring`** skill.

---

## Kit prerequisites (before running this prompt)

| # | Required | How |
|---|---|---|
| 1 | User story / spec | `documents/input/SPEC-<FEATURE>.md` (from `templates/SPEC_TEMPLATE.md`) **or** an @-mentioned story file **or** pasted text. Must include acceptance criteria. |
| 2 | Figma URL | `https://www.figma.com/design/<fileKey>/...?node-id=<id>` (or `figma.com/board/...` for FigJam) |
| 3 | Project context | `documents/input/PROJECT_CONTEX.md` or `PROJECT_CONTEXT.md` (from `templates/PROJECT_CONTEXT_TEMPLATE.md`). Used for §2 surface (Web / Mobile / Mixed). |
| 4 | Feature slug | Short kebab-case (e.g. `profile`, `checkout`, `contact-us`) used in filename and gap IDs. |

If any are missing, the agent will ask once and stop — do **not** expect it to invent the story or pick a Figma frame for you.

---

## Prompt — paste this into Cursor chat

```text
You are the Product QA + UX Validation agent. Run the Figma × user-story
design-gap review for this kit.

INPUTS (fill in before sending):
- Feature slug:     <e.g. profile>
- User story / spec: <path under documents/input/ or paste below>
- Acceptance criteria: <inside the spec, or paste explicitly as AC-1, AC-2, …>
- Figma URL:        <https://www.figma.com/design/<fileKey>?node-id=<id>>
- Frames to review: <screen-1, screen-2, … or "all linked frames">
- Project context:  <documents/input/PROJECT_CONTEX.md or PROJECT_CONTEXT.md>

PROCESS — follow the workflow in
.cursor/skills/qa-figma-user-story-review/SKILL.md exactly:

1. Confirm all four inputs above are present. If any are missing, list which
   ones, ask once, then stop.
2. Parse the user story: title, description, AC-1..AC-N, user actions,
   business rules, validation rules, required UI components, navigation flow,
   edge cases, success / failure states.
3. Read the Figma source via the plugin-figma-figma MCP server. Prefer
   get_design_context; use get_screenshot for visual-only checks and
   get_metadata when you only need names. Never read from a screenshot when a
   Figma URL is available.
4. For each reviewed screen, record: screen name + node id, inputs + types,
   CTAs (primary/secondary), labels, dropdowns/toggles, modals, validation
   messages shown, states visualised (empty / loading / error / success /
   disabled / partial), navigation paths, responsive variants, accessibility
   annotations.
5. Match each AC and story-named component to a Figma node id. Mark Matched,
   Mismatch, or Missing. Apply the dimension matrix from
   .cursor/rules/figma-user-story-review.rules.mdc §4 — never skip a
   dimension; mark N/A with a one-line reason instead.
6. Build gap findings with stable IDs FGAP-<FEATURE>-NNN, each carrying:
   Severity (Blocker / Major / Minor), Confidence (High / Medium / Low),
   Category, Story anchor (AC-N), Design anchor (screen :: node id),
   Expected vs Actual (one sentence each — mandatory), Suggested action.
7. Sort findings: Severity (Blocker → Major → Minor), then Confidence
   (High → Medium → Low) within each band.

OUTPUT — write a single Markdown file to:
  documents/output/Design Review/<FEATURE>_DESIGN_GAP_REVIEW.md

If a prior review already exists at that path, rename the old one to
<FEATURE>_DESIGN_GAP_REVIEW_<YYYY-MM-DD>.md before writing the new one.

Use the section order from the skill's "Output template":
  1. Header (story link, Figma URL, frames, project surface, reviewer, date)
  2. Matched Requirements (bullet list with screen + node id)
  3. Gap Findings (table + bullet expansion, sorted by Severity then Confidence)
  4. UX Risks (bullets with severity)
  5. Accessibility findings (FGAP IDs, severity, confidence)
  6. Improvement Suggestions (concrete, addressed to a named role)
  7. Clarification Needed (Missing Information / Ambiguities / Blocked or
     Untestable / Assumptions Avoided / Clarification Questions) — MANDATORY,
     even when empty (mark sub-sections "None")
  8. Handoff Hints (FGAP-... → TBD-TC-<FEATURE>-NNN proposals for the
     qa-manual-testcase-authoring skill)

HARD CONSTRAINTS:
- Source-bound: every gap cites a story anchor. "Best practice only" findings
  go under Improvement Suggestions, not Gap Findings.
- Never assume missing design = optional requirement.
- Never assume present design = satisfied requirement (check label, validation,
  state alignment).
- Never invent acceptance criteria or design behavior. Log under Clarification
  Needed.
- Treat Figma as supporting context only for backend / business rules; the
  story / spec wins (manual-qa-rules/01 §3).
- Never embed Figma access tokens, signed export URLs, or any other secret in
  the deliverable.
- Bullet-formatted findings, concise, critical first.

WHEN DONE: print a one-paragraph summary in chat with: deliverable path,
counts (Matched / Blocker / Major / Minor / Clarifications), and which
Handoff Hints should go to qa-manual-testcase-authoring next.
```

---

## One-liner variants

**Quick gap scan, single frame:**

```text
Run qa-figma-user-story-review against documents/input/SPEC-PROFILE.md
and Figma <URL>. Feature slug: profile. Frames: just the "Profile / Edit"
screen. Save to documents/output/Design Review/profile_DESIGN_GAP_REVIEW.md.
```

**Full feature, all linked frames:**

```text
Run qa-figma-user-story-review for the checkout feature. Spec:
documents/input/SPEC-CHECKOUT.md. Figma: <URL>. Frames: all linked. Project
context: documents/input/PROJECT_CONTEXT.md. Save the deliverable per the
skill, then suggest which High-confidence gaps to escalate to PM today.
```

**Re-review after designer fixes:**

```text
Re-run qa-figma-user-story-review for profile. Spec and feature unchanged.
New Figma URL: <URL>. Compare against the existing
documents/output/Design Review/profile_DESIGN_GAP_REVIEW.md — list which
FGAP IDs are now resolved, which are still open, and which are newly
introduced. Rename the old file with today's date suffix before writing the
new one.
```

---

## After the review — what to do with the output

1. **Walk the Clarification Needed section with PM / designer.** Resolve open questions before any testcase is authored — otherwise the testcases will inherit the same ambiguity.
2. **Approve High-confidence gaps.** Each becomes a row in `testcases/TC-<FEATURE>.md` via **`.cursor/skills/qa-manual-testcase-authoring/SKILL.md`** (use `prompts/04-frontend-manual-tests-generation.md` or `prompts/00-complete-qa-pipeline.md` for full lifecycle).
3. **Update `testcases/TRACEABILITY.md`** with the new TC-IDs, citing the FGAP IDs they came from.
4. **Reference the deliverable in the feature test plan** — `documents/output/Test Plan/TEST_PLAN_<FEATURE>.md` (per **`.cursor/skills/qa-test-plan-and-reporting/SKILL.md`**) should list the latest design-review file under "Known issues / open clarifications".
5. **Iterate.** A second review after designer / PM fixes uses the same FGAP IDs so resolution is trackable.
