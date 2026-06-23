# Traceability — TC-ID ↔ Spec ↔ Automation

Frontend OrangeHRM baseline. The table below is refreshed by `npm run testrail:import`
(`<!-- TRACEABILITY_TABLE_START -->` … `<!-- TRACEABILITY_TABLE_END -->`).

<!-- TRACEABILITY_TABLE_START -->
| TC-ID | Spec reference | Module / Layer | Automation path | Automated | TestRail case | ToBeAutomated |
|---|---|---|---|---|---|---|
| `WEB-LOGIN-001` | `automation/frontend/testcases.md` §WEB-LOGIN-001 | Authentication / Web UI | `automation/frontend/tests/auth/login.spec.js :: WEB-LOGIN-001 @smoke user can log in with valid credentials` | Yes | 2730181 | Yes (Playwright — automated) |
| `WEB-PASSWORD-001` | `automation/frontend/testcases.md` §WEB-PASSWORD-001 | Profile / Web UI | `automation/frontend/tests/profile/change-password.spec.js :: WEB-PASSWORD-001 user can open the profile menu and change the account password` | Yes | 2730182 | Yes (Playwright — automated) |
| `WEB-ADMIN-001` | `automation/frontend/testcases.md` §WEB-ADMIN-001 | Admin / Web UI | `automation/frontend/tests/admin/edit-user-username.spec.js :: WEB-ADMIN-001 user can search by username and update the selected admin record` | Yes | 2730183 | Yes (Playwright — automated) |
| `WEB-PIM-001` | `automation/frontend/testcases.md` §WEB-PIM-001 | PIM / Web UI | `automation/frontend/tests/pim/add-employee.spec.js :: WEB-PIM-001 user can add a new employee with profile photo` | Yes | 2730184 | Yes (Playwright — automated) |
| `WEB-BUZZ-001` | `automation/frontend/testcases.md` §WEB-BUZZ-001 | Buzz / Web UI | `automation/frontend/tests/buzz/create-photo-post.spec.js :: WEB-BUZZ-001 user can create a new buzz post with photo` | Yes | 2730185 | Yes (Playwright — automated) |
<!-- TRACEABILITY_TABLE_END -->
