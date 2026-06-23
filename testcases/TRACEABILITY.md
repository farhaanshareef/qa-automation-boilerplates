# Traceability Matrix

| TC-ID | Spec Reference | Module / Layer | Automation Path | ToBeAutomated |
|-------|----------------|----------------|-----------------|---------------|
| TC-REQRES-001 | FR-01, §2.1 U-LIST | API — Reqres Users | `automation/api/tests/reqres/test_users.py::test_tc_reqres_001_list_users_page_2` | Yes |
| TC-REQRES-002 | FR-01, §5 page/per_page | API — Reqres Users | `automation/api/tests/reqres/test_users.py::test_tc_reqres_002_custom_page_size` | Yes |
| TC-REQRES-003 | FR-01, §5 page boundary | API — Reqres Users | `automation/api/tests/reqres/test_users.py::test_tc_reqres_003_beyond_last_page` | Yes |
| TC-REQRES-004 | FR-01, §5 per_page | API — Reqres Users | `automation/api/tests/reqres/test_users.py::test_tc_reqres_004_full_catalog_one_page` | Yes |
| TC-REQRES-005 | FR-02, §3.1 | API — Reqres Users | `automation/api/tests/reqres/test_users.py::test_tc_reqres_005_get_user_by_id` | Yes |
| TC-REQRES-008 | FR-03, §2.1 U-GET-MISSING | API — Reqres Users | `automation/api/tests/reqres/test_users.py::test_tc_reqres_008_unknown_user_404` | Yes |
| TC-REQRES-009 | FR-04, §3.3 | API — Reqres Users | `automation/api/tests/reqres/test_users.py::TestReqresUsersWriteChain::test_tc_reqres_009_create_user` | Yes |
| TC-REQRES-011 | FR-05, §3.4 | API — Reqres Users | `automation/api/tests/reqres/test_users.py::TestReqresUsersWriteChain::test_tc_reqres_011_update_user` | Yes |
| TC-REQRES-015 | FR-07, §2.1 U-DELETE | API — Reqres Users | `automation/api/tests/reqres/test_users.py::TestReqresUsersWriteChain::test_tc_reqres_015_delete_user` | Yes |
| TC-REQRES-020 | FR-11, §2.3 A-REG-OK | API — Reqres Auth | `automation/api/tests/reqres/test_auth.py::test_tc_reqres_020_register_valid` | Yes |
| TC-MING-001 | GET /api/v1/users pagination | API — Mingleat Users | `automation/api/tests/mingleat/test_users_list.py::test_tc_ming_001_default_pagination` | Yes |
| TC-MING-002 | GET /api/v1/users page 2 | API — Mingleat Users | `automation/api/tests/mingleat/test_users_list.py::test_tc_ming_002_page_two` | Yes |
| TC-MING-003 | GET /api/v1/users pageSize=50 | API — Mingleat Users | `automation/api/tests/mingleat/test_users_list.py::test_tc_ming_003_page_size_50` | Yes |
| TC-MING-004 | GET /api/v1/users pageSize=100 | API — Mingleat Users | `automation/api/tests/mingleat/test_users_list.py::test_tc_ming_004_page_size_100` | Yes |
| TC-MING-005 | GET /api/v1/users sort asc | API — Mingleat Users | `automation/api/tests/mingleat/test_users_list.py::test_tc_ming_005_sort_name_asc` | Yes |
| TC-MING-006 | GET /api/v1/users sort desc | API — Mingleat Users | `automation/api/tests/mingleat/test_users_list.py::test_tc_ming_006_sort_name_desc` | Yes |
| TC-MING-007 | GET /api/v1/users search hit | API — Mingleat Users | `automation/api/tests/mingleat/test_users_list.py::test_tc_ming_007_search_hit` | Yes |
| TC-MING-008 | GET /api/v1/users search empty | API — Mingleat Users | `automation/api/tests/mingleat/test_users_list.py::test_tc_ming_008_search_miss` | Yes |
| TC-MING-009 | GET /api/v1/users statuses=ACTIVE | API — Mingleat Users | `automation/api/tests/mingleat/test_users_list.py::test_tc_ming_009_status_active` | Yes |
| TC-MING-010 | GET /api/v1/users statuses combined | API — Mingleat Users | `automation/api/tests/mingleat/test_users_list.py::test_tc_ming_010_statuses_combined` | Yes |
| TC-MING-011 | GET /api/v1/users roleIds unknown | API — Mingleat Users | `automation/api/tests/mingleat/test_users_list.py::test_tc_ming_011_role_ids_unknown` | Yes |
| TC-MING-012 | GET /api/v1/users roleIds known | API — Mingleat Users | `automation/api/tests/mingleat/test_users_list.py::test_tc_ming_012_role_ids_known` | Yes |
| TC-MING-013 | GET /api/v1/users combined query | API — Mingleat Users | `automation/api/tests/mingleat/test_users_list.py::test_tc_ming_013_combined_query` | Yes |
| TC-MING-014 | GET /api/v1/users invalid pageSize | API — Mingleat Users | `automation/api/tests/mingleat/test_users_list.py::test_tc_ming_014_invalid_page_size` | Yes |
