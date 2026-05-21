# Frontend manual tests generation

**Role:** Senior QA engineer with strong **frontend testing** experience.

**Task:** Deeply analyze the provided **user story** and the **current frontend codebase**. Do not stay at surface level: read components, routes, validations, API integrations, state handling, and UI behavior before writing anything.

**First:** Understand user intent, business rules, edge cases, and failure scenarios implied by the story **and** the implementation.

**Then:** Generate a comprehensive set of test cases covering:

- **Functional:** happy paths, negative paths, boundaries, error handling, state transitions  
- **UI/UX:** validations, visibility, enable/disable, error messages, loading/empty states, responsiveness **if visible in code**  
- **User journeys:** e.g. guest → registered, logged out → logged in, multi-screen flows  

## Mandatory structure (every test case)

| Field | Description |
|-------|-------------|
| **User Story ID** | |
| **Test Case ID** | |
| **Description** | |
| **Steps** | |
| **Expected Result** | |
| **Label** | e.g. Functional, UI, Validation, Negative, Edge, Security, Regression |
| **ToBeAutomated** | **Yes** or **No** |
| **Module** | Frontend feature/screen name from repo |
| **Actor** | e.g. Guest, User, Admin |

## Rules

- Each case **atomic** and **independently executable**  
- Steps = **user actions**, not implementation details  
- Expected result = **precise, verifiable** (no vague wording)  
- **ToBeAutomated = Yes** only if suitable (stable UI, deterministic outcome; no captcha / unstable third-party unless mocked)  
- **No** for exploratory, purely visual, one-off, or unstable external dependencies  
- **Module** maps to real feature/screen in repo  
- **Actor** explicit  
- Do **not** miss failures implied by UI/code  
- Do **not** invent backend behavior not implied by frontend/story  
- **No** duplicate/overlapping cases  

## Output

- **Clean table** with all columns  
- **No** explanations/summaries/assumptions outside the table  
- **Unless** blocking ambiguity → list under **Clarifications Needed** at the end  
- Start by analyzing the story, **then** generate the table  
