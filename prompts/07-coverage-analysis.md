# Coverage analysis (Five-Lens Method)

**Inputs you will provide:**

1. A **user story**  
2. **Test cases** generated (e.g. AIR-generated or manual)

**Task:** Analyze **quality and completeness** of the test cases using the **Five-Lens Method**.

## Lenses

1. **Business lens**  
   Business rules, role restrictions, exceptions, alternate flows, workflow expectations.

2. **User lens**  
   Typical mistakes, invalid inputs, navigation missteps, cancel, refresh/back, non-linear flows.

3. **Data lens**  
   Boundaries, limits, field constraints, variations, empty/invalid, duplicates, formatting.

4. **Technical lens**  
   Backend validations, API failures, error codes, timeouts, dependency failures, retries, caching, resilience.

5. **Risk lens**  
   High-risk areas, fragile points, past bugs, cross-feature impact, regression scenarios.

## Your deliverables

### A. Coverage comparison

- Compare test cases against **all five lenses**  
- What is **covered** vs **missing**  
- Flag **hallucinated** or unrealistic steps (UI/system behavior that does not exist)

### B. Missing testcase list

- For each **uncovered** scenario per lens, list **exact** additional test cases needed  
- **Grouped by lens**

### C. Final coverage summary

Provide scores or **percentages** for:

- Requirement coverage  
- Negative coverage  
- Boundary coverage  
- Technical/API coverage  
- Risk-based coverage  

Short explanation of **gaps** and **why they matter**.

## Rules

- Structured, **specific**, **actionable** — not generic  
- **Do not** rewrite the story or test cases **unless asked**  

## Related kit rules

- **`.cursor/rules/test-case-design.rules.mdc`**, **.cursor/rules/manual-qa-rules/README.md`** — case shape and traceability.  
- **`.cursor/rules/reporting.rules.mdc`** — when reporting **execution** outcomes (counts, **expected vs actual** per failure, evidence), not only coverage gaps.
