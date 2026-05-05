# Traceability — TC-ID ↔ Spec ↔ Automation

Authored manually by the `frontend-automation` agent for the OrangeHRM
frontend baseline. Every new or renamed automated test must add / update its
row here in the same change (per `.cursor/rules/automation-architecture.rules.mdc` §4).

| TC-ID | Spec reference | Module / Layer | Automation path | ToBeAutomated |
|---|---|---|---|---|
| `TC-WEB-LOGIN-001` | `documents/input/PROJECT_CONTEXT.md` §4 + `testcases/TC-WEB-ORANGEHRM.md` §TC-WEB-LOGIN-001 | Authentication / Web UI | `automation/frontend/tests/orangehrm/login.spec.ts` :: `TC-WEB-LOGIN-001 @smoke admin user can log in with valid credentials` | Yes (Playwright) |
| `TC-WEB-PASSWORD-001` | `testcases/TC-WEB-ORANGEHRM.md` §TC-WEB-PASSWORD-001 | My Account → Change Password / Web UI | `automation/frontend/tests/orangehrm/change-password.spec.ts` :: `TC-WEB-PASSWORD-001 admin can change own password from profile menu` | Yes (Playwright) |
| `TC-WEB-ADMIN-001` | `testcases/TC-WEB-ORANGEHRM.md` §TC-WEB-ADMIN-001 | Admin → User Management / Web UI | `automation/frontend/tests/orangehrm/admin-update-user.spec.ts` :: `TC-WEB-ADMIN-001 admin can search and update a system user username` | Yes (Playwright) |
| `TC-WEB-PIM-001` | `testcases/TC-WEB-ORANGEHRM.md` §TC-WEB-PIM-001 | PIM → Add Employee / Web UI | `automation/frontend/tests/orangehrm/pim-add-employee.spec.ts` :: `TC-WEB-PIM-001 admin can add a new employee with a profile photo and retry on duplicate id` | Yes (Playwright) |
| `TC-WEB-BUZZ-001` | `testcases/TC-WEB-ORANGEHRM.md` §TC-WEB-BUZZ-001 | Buzz / Web UI | `automation/frontend/tests/orangehrm/buzz-post.spec.ts` :: `TC-WEB-BUZZ-001 admin can create a Buzz post with a photo and see it in the feed` | Yes (Playwright) |
