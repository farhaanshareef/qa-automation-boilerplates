# Traceability Matrix

> **⚠️ Sample / historical only — not used by this repo's pipeline.**
>
> In the hybrid TestRail + CQM framework under `automation/`, traceability is **auto-generated** in each sub-framework's `caseMapping.json` by `npm run testrail:import`. There is no hand-maintained traceability matrix.
>
> The table below is a kit sample from when the framework was on pytest with a `testcases/` root. Treat it as a reference for the *kind* of mapping the kit can produce, not as live data. See `AGENTS.md` § "Hybrid framework adaptation".

| TC-ID | Spec Reference | Module / Layer | Automation Path | ToBeAutomated |
|-------|----------------|----------------|-----------------|---------------|
| TC-REQRES-001 | FR-01, §2.1 U-LIST | API — Users List | `automation/backend/tests/test_reqres_users_list.py::test_tc_reqres_001_list_users_page_2` | Yes |
| TC-REQRES-002 | FR-01, §5 boundary | API — Users List | `automation/backend/tests/test_reqres_users_list.py::test_tc_reqres_002_list_users_page_1` | Yes |
| TC-REQRES-003 | FR-01, §5 boundary | API — Users List | `automation/backend/tests/test_reqres_users_list.py::test_tc_reqres_003_list_users_beyond_last_page` | Yes |
| TC-REQRES-004 | FR-01, §5 boundary | API — Users List | `automation/backend/tests/test_reqres_users_list.py::test_tc_reqres_004_list_users_page_zero` | Yes |
| TC-REQRES-005 | FR-02, §3.1 | API — Users Get | `automation/backend/tests/test_reqres_users_get.py::test_tc_reqres_005_get_user_id_2` | Yes |
| TC-REQRES-006 | FR-02, §5 boundary | API — Users Get | `automation/backend/tests/test_reqres_users_get.py::test_tc_reqres_006_get_user_min_id` | Yes |
| TC-REQRES-007 | FR-02, §5 boundary | API — Users Get | `automation/backend/tests/test_reqres_users_get.py::test_tc_reqres_007_get_user_max_id` | Yes |
| TC-REQRES-008 | FR-03, §2.1 U-GET-MISSING | API — Users Get | `automation/backend/tests/test_reqres_users_get.py::test_tc_reqres_008_get_user_not_found` | Yes |
| TC-REQRES-009 | FR-04, §3.3 | API — Users Create | `automation/backend/tests/test_reqres_users_write.py::test_tc_reqres_009_create_user` | Yes |
| TC-REQRES-010 | FR-04, §5, C-01 | API — Users Create | `automation/backend/tests/test_reqres_users_write.py::test_tc_reqres_010_create_user_boundary` | Yes |
| TC-REQRES-011 | FR-05, §3.4 | API — Users Update | `automation/backend/tests/test_reqres_users_write.py::test_tc_reqres_011_put_user` | Yes |
| TC-REQRES-012 | FR-05, §5, C-01 | API — Users Update | `automation/backend/tests/test_reqres_users_write.py::test_tc_reqres_012_put_user_empty_body` | Yes |
| TC-REQRES-013 | FR-06, §3.4 | API — Users Update | `automation/backend/tests/test_reqres_users_write.py::test_tc_reqres_013_patch_user` | Yes |
| TC-REQRES-014 | FR-06, §5, C-01 | API — Users Update | `automation/backend/tests/test_reqres_users_write.py::test_tc_reqres_014_patch_user_empty_body` | Yes |
| TC-REQRES-015 | FR-07, §2.1 U-DELETE | API — Users Delete | `automation/backend/tests/test_reqres_users_write.py::test_tc_reqres_015_delete_user` | Yes |
| TC-REQRES-016 | FR-08, §2.1 U-DELAY | API — Users Delay | `automation/backend/tests/test_reqres_users_list.py::test_tc_reqres_016_delayed_response` | Yes |
| TC-REQRES-017 | FR-09, §2.2 R-LIST | API — Resources | `automation/backend/tests/test_reqres_resources.py::test_tc_reqres_017_list_resources` | Yes |
| TC-REQRES-018 | FR-10, §2.2 R-GET | API — Resources | `automation/backend/tests/test_reqres_resources.py::test_tc_reqres_018_get_resource` | Yes |
| TC-REQRES-019 | FR-10, §2.2 R-GET-MISSING | API — Resources | `automation/backend/tests/test_reqres_resources.py::test_tc_reqres_019_get_resource_not_found` | Yes |
| TC-REQRES-020 | FR-11, §2.3 A-REG-OK | API — Auth Register | `automation/backend/tests/test_reqres_auth.py::test_tc_reqres_020_register_success` | Yes |
| TC-REQRES-021 | FR-12, §2.3 A-REG-FAIL | API — Auth Register | `automation/backend/tests/test_reqres_auth.py::test_tc_reqres_021_register_missing_password` | Yes |
| TC-REQRES-022 | FR-13, §2.3 A-REG-FAIL2 | API — Auth Register | `automation/backend/tests/test_reqres_auth.py::test_tc_reqres_022_register_unknown_email` | Yes |
| TC-REQRES-023 | FR-14, §2.3 A-LOGIN-OK | API — Auth Login | `automation/backend/tests/test_reqres_auth.py::test_tc_reqres_023_login_success` | Yes |
| TC-REQRES-024 | FR-15, §2.3 A-LOGIN-FAIL | API — Auth Login | `automation/backend/tests/test_reqres_auth.py::test_tc_reqres_024_login_missing_password` | Yes |
| TC-REQRES-025 | FR-16 | API — Cross-cutting | Validated within individual test assertions | Yes |
