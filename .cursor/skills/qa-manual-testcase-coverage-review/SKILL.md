---
name: qa-manual-testcase-coverage-review
description: >-
  Five-Lens coverage review of manual testcases against spec or user story before
  TestRail publish or automation. Scores Business, User, Data, Technical, and Risk
  lenses; flags hallucinations; lists missing scenarios; writes a mandatory report
  under documents/output/Manual TC Coverage Review/REVIEW_<FEATURE>_FIVE_LENS.md
  with a TestRail publish gate. Use automatically after manual-testcase-authoring
  or when the user asks for testcase coverage review, Five-Lens gate, or pre-TestRail
  quality check.
---

# Manual testcase coverage review (Five-Lens)

## When to run (mandatory)

Run **automatically** after every `testcases/TC-<FEATURE>.md` delivery and **before**:

- **`qa-testrail-publish`** (TestRail)
- Layer automation agents (unless user explicitly skips review)

## Inputs

1. **Spec** — `documents/input/SPEC*.md` matching the feature (preferred over paraphrase).
2. **TC file** — `testcases/TC-<FEATURE>.md`.

## Output (required)

Save:

`documents/output/Manual TC Coverage Review/REVIEW_<FEATURE>_FIVE_LENS.md`

`<FEATURE>` = TC filename without `TC-` prefix (e.g. `TC-REQRES_API_CRUD.md` → `REQRES_API_CRUD`).

### Report sections (in order)

1. Metadata (spec path, TC path, date, reviewer)
2. **Task A** — Five-lens comparison table
3. **Task B** — Missing scenarios by lens (spec-backed only; gaps → Clarification Needed)
4. **Task C** — Summary metrics + per-lens scores
5. **Recommended testcase append list** (user decision — see below)
6. **Gate status** (mandatory footer):

```markdown
## Gate status

| Check | Result |
|-------|--------|
| Five-lens review complete | Yes |
| All lenses ≥ 80% (or explicitly waived) | PASS \| WAIVED |
| TestRail publish allowed | Yes \| No |
| Automation hand-off allowed | Yes \| No \| Partial |
| Reviewed | YYYY-MM-DD |
| TC file | testcases/TC-<FEATURE>.md |
| Spec | documents/input/SPEC-<FEATURE>.md |
| Waivers / notes | (none or list) |
```

Set **`TestRail publish allowed | Yes`** only when every lens ≥ **80%** against **source-bounded** expectations, **or** the user has **explicitly waived** documented gaps in the same session.

### Recommended testcase append list (mandatory in report)

After **Task C**, add a consolidated table of every Task B suggestion the user may act on:

```markdown
## Recommended testcase append list (user decision)

| Suggested TC-ID | Title | Lens | Type | Spec anchor | Appendable | Blocked reason |
|-----------------|-------|------|------|-------------|------------|------------------|
| TC-XXX-007 | … | Technical | Negative | FR-… §… | Yes | — |
| TC-XXX-008 | … | Data | Boundary | — | **No** | Spec silent (Q-04) |
```

- **`Appendable | Yes`** — spec-backed; safe to append as a full case when the user confirms.
- **`Appendable | No`** — blocked (spec silent, clarification needed, or would hallucinate behavior). List under **Blocked recommendations**; do **not** append unless PM answers the linked question.

## Post-review user flow (mandatory — do not skip)

After writing the report (and timestamped archive if the team uses one), **stop and present** the following in chat **before** TestRail or automation.

### Step 1 — Show coverage summary

Display **Task C** metrics and Five Lens scores as tables (requirement / negative / boundary / technical / risk % + lens % + ≥80% column). Link the report path.

### Step 2 — Show recommended test cases (append gate)

Display the **Recommended testcase append list** table. Split clearly:

- **Appendable now** — rows with `Appendable | Yes` (include lens, type, spec anchor, and which coverage metric each row would improve).
- **Blocked** — rows with `Appendable | No` + blocked reason (do not offer to append these).

**Ask once:**

> **Include appendable recommended cases in `testcases/TC-<FEATURE>.md`?**
> - **Append** — add full TC blocks for every **Appendable | Yes** row; update `testcases/TRACEABILITY.md`; re-run coverage review if the suite changed materially.
> - **Skip** — keep the current suite unchanged; proceed to the TestRail step.

**Rules:**

- **Do not** append without explicit user confirmation (`Append`, `yes`, `include them`, etc.).
- **Do not** append **No** rows — log them in the gaps section only.
- If the user chooses **Append** and there are zero **Yes** rows, say so and proceed to Step 3.
- If the user appends cases, use **`.cursor/skills/qa-manual-testcase-authoring/SKILL.md`** schema; do **not** rewrite existing case prose.

### Step 3 — TestRail publish gate (user choice)

Only after Step 2 is resolved. If **`TestRail publish allowed | Yes`** in the gate footer:

**Ask once:**

> **Publish manual cases to TestRail?**
> - **Publish now** — delegate to **`qa-testrail-publish`** (`--file testcases/TC-<FEATURE>.md`).
> - **Skip** — do not publish; proceed to automation hand-off (or next pipeline step the user requested).

If **`TestRail publish allowed | No`**, state why and **do not** offer publish — proceed only to automation if the gate allows **`Automation hand-off allowed`**.

**Rules:**

- **Do not** publish without explicit user confirmation.
- **Do not** skip Step 2 to jump to TestRail.

### Step 4 — Hand-off

After Step 3:

- **Publish chosen** → run **`qa-testrail-publish`**; then offer automation if `Automation hand-off allowed` is Yes or Partial.
- **Publish skipped** → offer **`api-automation-python`** / layer agents per `ToBeAutomated` flags and `PROJECT_CONTEXT` §2.

## Workflow (agent execution order)

1. Read spec + TC file + `testcases/TRACEABILITY.md`.
2. Score five lenses (0–100%). Exclude spec-silent areas from denominator; document as **Spec gap — not scored**.
3. Complete Tasks A, B, C per `.cursor/agents/manual-testcase-coverage-review.md`.
4. Write the **Recommended testcase append list** section.
5. Write the report file (+ timestamped archive when re-reviewing).
6. Execute **Post-review user flow** Steps 1–4 above — **wait for user choices** at Steps 2 and 3.

## Authoritative agent

`.cursor/agents/manual-testcase-coverage-review.md`

## Won't do

- Invent requirements to reach 80%.
- Rewrite existing TC prose unless the user asks.
- **Append recommended cases without explicit user confirmation.**
- Publish to TestRail or write automation code.
