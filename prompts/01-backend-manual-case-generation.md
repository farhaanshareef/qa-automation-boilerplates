# Backend manual case generation

**Role:** Act as a senior backend QA engineer.

**Task:** Analyze the provided backend repository strictly from a **backend testing** perspective.

**Inspect:** Controllers, routes, middleware, guards, validators, DTOs, services, and error handling.

**Derive requirements from code**, not assumptions.

## API ordering

- List APIs in **execution order**, ensuring prerequisites and post-requisites are respected.
- Account for authentication, entity creation, state transitions, updates, soft deletes, restores, and cleanup flows.

## Actors and role-based suites

- Identify all **user roles** defined in the system.
- If multiple roles exist, explicitly define **actors** and create **separate test suites per actor**.
- At minimum, handle these actors where applicable: **Admin**, **User**, **Guest**.
- Ensure **role-based access** is validated for every endpoint.
- **Unauthorized roles** must be tested explicitly.

## Test coverage requirements

For **every API** and for **every applicable actor**, generate exhaustive test cases covering:

- Positive scenarios  
- Negative scenarios  
- Unauthorized and forbidden access  
- Invalid and boundary inputs  
- Schema and datatype validation  
- Business rule violations  
- Security scenarios: SQL injection, XSS payloads, ID tampering, mass assignment, role escalation  
- Performance: response time **under 3 seconds**

## Test case quality rules

- Each test case must be **execution-ready** and **self-sufficient**.
- Do **not** generate high-level or vague cases.
- Every test must include **payload**, **expected response**, and **concrete assertions**.

## Mandatory format (every test case — do not skip or rename sections)

| Section | Content |
|---------|---------|
| **ID** | Unique, readable |
| **Description** | Clear |
| **Preq** | Prerequisites |
| **Module** | e.g. AUTH / PRODUCT / CHECKOUT |
| **Label** | Functional / Performance / Security |
| **Payload** | Complete example request body where applicable; for negative cases, invalid/boundary values |
| **Expected Response** | HTTP status; body structure with keys and example values; or **explicitly** “empty body” |
| **Expected Assertions** | Status; auth/role behavior; mandatory keys; datatype/schema; business logic; error message safety; **response time &lt; 3s** |
| **Expected Result** | Short summary (no duplicate of assertions) |

### Section guidelines

- **Payload:** Full example; negative cases show invalid/boundary values clearly.  
- **Expected Response:** Status code + body structure or empty.  
- **Expected Assertions:** Verifiable list as above.  
- **Expected Result:** Concise outcome.

## Output structure

- Group test cases **by actor**.  
- Within each actor, group **by module**.  
- Test case IDs: **unique, consistent, readable**.

## Mindset

- Think like backend QA validating **production-ready** APIs.  
- Assume tests will be **automated**.  
- Do not skip edge cases or security risks.
