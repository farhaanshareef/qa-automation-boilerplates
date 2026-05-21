# Feature test plan — Contact Us link navigation

**Version:** 0.1  
**Date:** 2026-04-16  
**Spec:** `documents/input/SPEC_CONTACT-US.md`  
**Context:** `documents/input/PROJECT_CONTEXT.md`

---

## 1. Objectives

- Prove **FR-01**: from **`https://www.venturedive.com/apac`**, user activates **Contact Us** in the **header (top-right area)**.
- Prove **FR-02**: browser lands on **`https://www.venturedive.com/contact-us`** exactly.

## 2. Out of scope

Contact form behaviour, footer-only links, performance SLAs beyond normal load.

## 3. References

| Document | Path |
|----------|------|
| Specification | `documents/input/SPEC_CONTACT-US.md` |
| Project context | `documents/input/PROJECT_CONTEXT.md` |
| Test strategy | `documents/input/TEST_STRATEGY.md` |

## 4. Environments

| Step | URL |
|------|-----|
| Entry | `https://www.venturedive.com/apac` |
| Assert | `https://www.venturedive.com/contact-us` |

## 5. Req → planned TC-ID

| Req | TC-ID | Automation |
|-----|--------|--------------|
| FR-01 | TC-CU-001 | `contact-navigation.spec.ts` |
| FR-02 | TC-CU-002 | same |

## 6. Gaps / questions

- **SPEC §6:** H1/title vs URL-only — automation is **URL-only** until PM confirms.
