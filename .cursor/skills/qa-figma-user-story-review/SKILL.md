---
name: qa-figma-user-story-review
description: >-
  Reviews a user story / acceptance criteria against a Figma design and
  produces a structured gap analysis under
  documents/output/Design Review/<FEATURE>_DESIGN_GAP_REVIEW.md. Reads the
  Figma source via the plugin-figma-figma MCP server (get_design_context,
  get_screenshot, get_metadata, get_figjam), extracts story requirements,
  matches them to design components, and emits findings with stable
  FGAP-<FEATURE>-NNN ids, Severity (Blocker/Major/Minor), Confidence
  (High/Medium/Low), and a mandatory Clarification Needed section. Hands off
  approved High-confidence gaps to qa-manual-testcase-authoring for
  testcases/TC-<FEATURE>.md. Use when the user asks to review a Figma design
  against a user story, do a design gap analysis, validate acceptance criteria
  against UI, audit a Figma file for missing states / fields / validations /
  flows, or run a UX / accessibility consistency review against a story.
---

# Figma × user-story design-gap review — this repository

Authoritative contract: **`.cursor/rules/figma-user-story-review.rules.mdc`** — this skill is the *how-to*. It does not redefine the rules.

**Sister skills / rules to compose with:**

- **`qa-manual-testcase-authoring`** (`.cursor/skills/qa-manual-testcase-authoring/SKILL.md`) — picks up High-confidence gaps approved by PM/designer and turns them into `testcases/TC-<FEATURE>.md` rows.
- **`qa-test-plan-and-reporting`** (`.cursor/skills/qa-test-plan-and-reporting/SKILL.md`) — feature test plan under `documents/output/Test Plan/` references the latest `<FEATURE>_DESIGN_GAP_REVIEW.md` as a known-issues input.
- **`.cursor/rules/manual-qa-rules/01-global-qa-rules.mdc`** + **`05-output-review-rules.mdc`** + **`03-frontend-qa-rules.mdc`** — the source-bound, gaps/questions, and UI-coverage discipline this skill applies.
- **`mcps/plugin-figma-figma`** — the official Figma MCP server. **Always** prefer this over screenshots when a Figma URL is available.

## When to use this skill

Invoke when the user asks any of:

- "Review this Figma against the user story and tell me what's missing."
- "Do a design gap analysis for `<FEATURE>`."
- "Compare AC-3 / AC-4 against the linked Figma frame."
- "Audit this design for missing states / validations / accessibility."
- "What gaps does this Figma have vs `documents/input/SPEC-PROFILE.md`?"
- "Generate a UX / accessibility consistency review for the checkout flow."

If the user instead asks to **write testcases** from a story (with or without a design), hand off to `qa-manual-testcase-authoring`. Design review is *upstream* of test authoring.

## Inputs you must collect before starting

The review is invalid without all four (per the rule §1):

1. **User story / spec** — `documents/input/SPEC-<FEATURE>.md` or a path the user @-mentions, or pasted text in chat. Must include or link to **acceptance criteria**.
2. **Figma source** — a `figma.com/design/...` URL (or `figma.com/board/...` for FigJam, `figma.com/make/...` for Make). Parse `fileKey` and `nodeId` per the MCP server's URL parsing rules.
3. **Active project context** — `documents/input/PROJECT_CONTEX.md` or `PROJECT_CONTEXT.md` (`.cursor/rules/qa-automation-agent.mdc` precedence). Use **§2** to know whether responsive / native-app expectations apply.
4. **Feature name** — short kebab-case slug used in the deliverable filename and gap IDs (e.g. `profile`, `checkout`, `contact-us`).

If any are missing: **ask once, list which are missing, stop**. Do not synthesize a story or pick a "default" Figma frame.

## Workflow

### Step 1 — Parse the user story

Extract into a working table the agent keeps in memory (do **not** write it to disk yet):

- Title
- One-line description (As a ... I want ... so that ...)
- Acceptance Criteria (each as `AC-N`)
- User actions (verbs the actor performs)
- Business rules (limits, calculations, role gating, ordering)
- Validation rules (format, length, required-ness, allowed values)
- Required UI components (named by the story — fields, CTAs, lists, modals)
- Required navigation flow (entry → success exit → cancel / error)
- Edge cases the story names
- Success / failure states the story names

Anything not in the story is **not** a story requirement — record it in *Clarification Needed* if you suspect it is intended.

### Step 2 — Read the Figma source via the MCP server

Use **`plugin-figma-figma`** tools (call only after reading the descriptor for required parameters):

| Goal | MCP tool |
|---|---|
| Primary read of a design frame + auto-extracted hints | `get_design_context` (fileKey, nodeId) |
| Visual-only screenshot for a node | `get_screenshot` |
| File / page / node metadata when you need names without the full code | `get_metadata` |
| FigJam board (figma.com/board/...) | `get_figjam` |

Convert URL `?node-id=:id` from `-` to `:` form (e.g. `?node-id=12-345` → `12:345`) per the server's URL parsing rules. If the user gave only the file URL with no node id, **ask** which frame(s) to review — do not silently default to the first canvas page.

For each screen reviewed, record (in memory):

- Screen name + Figma node id
- Sections / regions
- Inputs (with type if visible) and labels
- CTAs (primary / secondary / tertiary, placement)
- Dropdowns, checkboxes, toggles
- Modals / dialogs / popovers
- Validation messages shown
- States visualized (empty / loading / error / success / disabled / partial)
- Navigation paths (links, back / cancel)
- Responsive variants if multiple frames are tagged for breakpoints
- Accessibility annotations (alt text, focus order, labels) when present

If a screen lacks a state visualisation, record it as `not shown` — that becomes a `Missing State` finding, not an assumption that the state is absent at runtime.

### Step 3 — Match story → design

For each AC and each story-named component / flow:

- Find the Figma node(s) that satisfy it. Record `<screen>::<node id>`.
- If satisfied, mark **Matched** for the deliverable's section 2.
- If satisfied with caveats (e.g. label differs, mandatory indicator missing), mark as a **Mismatch** gap for section 3.
- If unsatisfied, mark as a **Missing** gap.

Use the dimensions matrix from the rule §4 (Fields / Validations / States / CTAs / Flows / Permissions / Modals / Copy / Responsive / Accessibility) — do not skip dimensions; mark `N/A` with a reason instead.

### Step 4 — Generate findings

For each gap, build a row with stable id `FGAP-<FEATURE>-NNN` (zero-padded, increasing across the suite). Every row needs:

- **Severity** — `Blocker` (story can't pass without it), `Major` (significant degradation), `Minor` (polish).
- **Confidence** — `High` (clearly missing / contradicts story), `Medium` (likely mismatch, needs PM/designer confirmation), `Low` (requirement / design ambiguous — log a Clarification Question too).
- **Category** — Field / Validation / State / Flow / CTA / Accessibility / Responsive / Permission / Copy / Other.
- **Story anchor** — quote the AC line or paraphrase + cite `AC-N`.
- **Design anchor** — `<screen name> :: <node id>` or `absent — not found in linked nodes`.
- **Expected vs Actual** — one sentence each. **Mandatory.**
- **Suggested action** — `Designer to add` / `PM to clarify` / `Engineering to confirm with backend` / `Add testcase to cover behavior`.

### Step 5 — Write the deliverable

Path: **`documents/output/Design Review/<FEATURE>_DESIGN_GAP_REVIEW.md`** — never overwrite an older review; if one exists, rename it `<FEATURE>_DESIGN_GAP_REVIEW_<YYYY-MM-DD>.md` first.

Use the section order from the rule §2 (Header → Matched → Gap Findings table+bullets → UX Risks → Accessibility → Improvement Suggestions → **Clarification Needed (mandatory)** → Handoff Hints).

### Step 6 — Hand off

In the **Handoff Hints** section, for every `High`-confidence gap, propose a `TBD-TC-<FEATURE>-NNN` id that the **`qa-manual-testcase-authoring`** skill will create in `testcases/TC-<FEATURE>.md` once the gap is approved. Reference each by `FGAP-...` so the chain is traceable end-to-end.

## Output template

Use this skeleton verbatim (replace `<...>` placeholders):

```markdown
# Design Gap Review — <Feature Name>

| Item | Value |
|---|---|
| Story / spec | `documents/input/SPEC-<FEATURE>.md` §<section> |
| Figma source | https://www.figma.com/design/<fileKey>?node-id=<id> |
| Frames reviewed | <screen-1>, <screen-2>, … (<count> total) |
| Project surface | Web | Mobile | Mixed (from PROJECT_CONTEXT §2) |
| Reviewer | agent (model: <model name>) |
| Date | YYYY-MM-DD |

## 1. Matched Requirements

- AC-1 — Profile fields render (First name, Last name, Email) — **Profile / 12:345**
- AC-2 — Save button present and labeled "Save changes" — **Profile / 12:367**

## 2. Gap Findings

| Gap ID | Severity | Confidence | Category | Story anchor | Design anchor | Expected vs Actual | Suggested action |
|---|---|---|---|---|---|---|---|
| FGAP-PROFILE-001 | Blocker | High | Validation | AC-3: phone must validate E.164 | Profile / 12:402 | **Expected:** inline error on invalid phone. **Actual:** no error state shown. | Designer to add |
| FGAP-PROFILE-002 | Major | High | State | AC-5: show loading while saving | Profile / 12:367 (Save CTA) | **Expected:** spinner / disabled CTA on submit. **Actual:** no loading state in design. | Designer to add |
| FGAP-PROFILE-003 | Major | Medium | Field | AC-1: email required | absent — not found in linked nodes | **Expected:** Email field visible and required-marked. **Actual:** field not present in the reviewed frame. | PM to clarify |

(then bullet-expand each row with the same FGAP id for readers who scan instead of read tables)

## 3. UX Risks

- Save CTA placement competes with Cancel of equal weight — likely user error on destructive action.
- Field group spacing under 8 px — labels feel attached to the wrong input.

## 4. Accessibility findings

- FGAP-PROFILE-010 — Major / High — focus order not annotated for the modal in `Profile / 12:520`.
- FGAP-PROFILE-011 — Minor / Medium — phone-error icon lacks adjacent text label (screen-reader risk).

## 5. Improvement suggestions

- Designer: add an explicit "unsaved changes" confirm dialog when Cancel is pressed with dirty fields.
- PM: clarify whether email change should re-trigger verification (story is silent).

## 6. Clarification Needed

**Missing Information**
- Story does not specify max length on `Bio` field shown in design.

**Ambiguities**
- AC-4 says "show success message" — design has a toast and a banner; which is canonical?

**Blocked or Untestable**
- Responsive behavior on tablet (`PROJECT_CONTEXT` §2 = Web) — no breakpoint frames were linked.

**Assumptions Avoided**
- Did **not** assume password change is in scope just because the design has a "Security" tab.

**Clarification Questions**
1. Is the email field required (AC-1 says yes, design omits)?
2. Which success affordance is canonical — toast or banner?
3. Are tablet / mobile breakpoints in scope for v1?

## 7. Handoff Hints

| Gap ID | Proposed testcase id | Notes |
|---|---|---|
| FGAP-PROFILE-001 | TBD-TC-PROFILE-014 | Negative phone validation |
| FGAP-PROFILE-002 | TBD-TC-PROFILE-015 | Loading-state assertion |
| FGAP-PROFILE-010 | TBD-TC-PROFILE-A01 | Accessibility — focus order |
```

## Confidence scoring — quick reference

| Confidence | When to use | Escalation |
|---|---|---|
| **High** | Story states it; design clearly omits / contradicts. Or design clearly contradicts a written AC. | Always proposes a handoff testcase id. |
| **Medium** | Likely gap, but story or design wording leaves room for interpretation. | Add a Clarification Question. |
| **Low** | Both story and design are ambiguous. | Move to **Clarification Needed**, do not list as a gap. |

## Hard "won't do"

- ❌ Will **not** start the review without all four inputs from §1 of the rule. Will ask once, list missing, stop.
- ❌ Will **not** read Figma from a screenshot when a Figma URL is available — uses `plugin-figma-figma` MCP first.
- ❌ Will **not** mark an item *Matched* without a Figma node id.
- ❌ Will **not** invent acceptance criteria, validation rules, copy, error messages, or design behavior.
- ❌ Will **not** treat Figma as authoritative for backend / business rules (Figma is *supporting* per `manual-qa-rules/01-global-qa-rules.mdc` §3).
- ❌ Will **not** skip secondary screens, modals, or hidden interactions.
- ❌ Will **not** omit the **Clarification Needed** section.
- ❌ Will **not** generate testcases inside the review file — handoff to `qa-manual-testcase-authoring` is a separate, downstream step.
- ❌ Will **not** embed Figma access tokens, signed export URLs, or other secrets in the deliverable.
- ❌ Will **not** overwrite a previous `<FEATURE>_DESIGN_GAP_REVIEW.md` — rename old to `<FEATURE>_DESIGN_GAP_REVIEW_<YYYY-MM-DD>.md` first.
