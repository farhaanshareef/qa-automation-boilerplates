"""Reqres users API tests."""
from __future__ import annotations

import pytest

from config.users_constants import (
    BEYOND_LAST_PAGE,
    CUSTOM_PER_PAGE,
    FIRST_PAGE,
    FULL_LIST_PER_PAGE,
    KNOWN_USER,
    KNOWN_USER_ID,
    LIST_PAGE,
    PER_PAGE,
    TOTAL_USERS,
    UNKNOWN_USER_ID,
)
from config.users_runtime import require_created_user_id, reset_created_user_id, set_created_user_id
from helpers.users_helpers import user_path, users_list_path, users_list_query
from payloads.user_management import CREATE_USER_PAYLOAD, UPDATE_USER_PAYLOAD
from utils.assertions.core_assertions import (
    assert_json_content_type,
    assert_request_echoed_in_response,
    assert_response_time,
    assert_schema,
    assert_status,
    as_object,
    expect_iso_timestamp,
)
from utils.assertions.users_assertions import assert_pagination_meta, assert_user_body
from utils.http.request_handler import delete, get, post, put
from utils.schema_catalog import (
    USER_CREATE_SCHEMA,
    USER_GET_SCHEMA,
    USER_UPDATE_SCHEMA,
    USERS_LIST_SCHEMA,
)

pytestmark = pytest.mark.live


@pytest.mark.smoke
def test_tc_reqres_001_list_users_page_2() -> None:
    """TC-REQRES-001 — GET /api/users?page=2 returns paginated user list."""
    response = get(users_list_path(), query=users_list_query(LIST_PAGE))

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, USERS_LIST_SCHEMA)
    listed = assert_pagination_meta(response.body, {"page": LIST_PAGE, "perPage": PER_PAGE, "maxDataLength": PER_PAGE})
    assert len(listed["users"]) <= listed["perPage"]


@pytest.mark.regression
def test_tc_reqres_002_custom_page_size() -> None:
    """TC-REQRES-002 — GET /api/users?page=1&per_page=3 returns custom page size."""
    response = get(users_list_path(), query=users_list_query({"page": FIRST_PAGE, "perPage": CUSTOM_PER_PAGE}))

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, USERS_LIST_SCHEMA)
    listed = assert_pagination_meta(
        response.body,
        {"page": FIRST_PAGE, "perPage": CUSTOM_PER_PAGE, "total": TOTAL_USERS, "maxDataLength": CUSTOM_PER_PAGE},
    )
    assert len(listed["users"]) == CUSTOM_PER_PAGE


@pytest.mark.regression
def test_tc_reqres_003_beyond_last_page() -> None:
    """TC-REQRES-003 — GET /api/users beyond last page returns empty data array."""
    response = get(users_list_path(), query=users_list_query({"page": BEYOND_LAST_PAGE, "perPage": PER_PAGE}))

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, USERS_LIST_SCHEMA)
    listed = assert_pagination_meta(
        response.body,
        {"page": BEYOND_LAST_PAGE, "perPage": PER_PAGE, "total": TOTAL_USERS},
    )
    assert listed["users"] == []


@pytest.mark.regression
def test_tc_reqres_004_full_catalog_one_page() -> None:
    """TC-REQRES-004 — GET /api/users?page=1&per_page=12 returns full catalog on one page."""
    response = get(users_list_path(), query=users_list_query({"page": FIRST_PAGE, "perPage": FULL_LIST_PER_PAGE}))

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, USERS_LIST_SCHEMA)
    listed = assert_pagination_meta(
        response.body,
        {"page": FIRST_PAGE, "perPage": FULL_LIST_PER_PAGE, "total": TOTAL_USERS, "totalPages": 1},
    )
    assert len(listed["users"]) == TOTAL_USERS


@pytest.mark.smoke
def test_tc_reqres_005_get_user_by_id() -> None:
    """TC-REQRES-005 — GET /api/users/2 returns user with canonical schema."""
    response = get(user_path(KNOWN_USER_ID))

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, USER_GET_SCHEMA)
    assert_user_body(response.body, KNOWN_USER_ID)
    data = as_object(as_object(response.body)["data"])
    assert data["email"] == KNOWN_USER["email"]
    assert data["first_name"] == KNOWN_USER["first_name"]
    assert data["last_name"] == KNOWN_USER["last_name"]


@pytest.mark.regression
def test_tc_reqres_008_unknown_user_404() -> None:
    """TC-REQRES-008 — GET /api/users/23 returns 404 for unknown user."""
    response = get(user_path(UNKNOWN_USER_ID))

    assert_status(response, 404)
    assert_response_time(response)
    assert_json_content_type(response)
    assert response.body == {}


@pytest.mark.regression
class TestReqresUsersWriteChain:
    @pytest.fixture(scope="class", autouse=True)
    def _reset_created_user_once(self) -> None:
        reset_created_user_id()

    def test_tc_reqres_009_create_user(self) -> None:
        """TC-REQRES-009 — POST /api/users creates user and echoes payload."""
        response = post(users_list_path(), body=CREATE_USER_PAYLOAD)

        assert_status(response, 201)
        assert_response_time(response)
        assert_json_content_type(response)
        assert_schema(response, USER_CREATE_SCHEMA)
        assert_request_echoed_in_response(CREATE_USER_PAYLOAD, response)
        body = as_object(response.body)
        assert isinstance(body["id"], str)
        expect_iso_timestamp(body["createdAt"])
        set_created_user_id(body["id"])

    def test_tc_reqres_011_update_user(self) -> None:
        """TC-REQRES-011 — PUT /api/users/{id} replaces created user."""
        user_id = require_created_user_id()
        response = put(user_path(user_id), body=UPDATE_USER_PAYLOAD)

        assert_status(response, 200)
        assert_response_time(response)
        assert_json_content_type(response)
        assert_schema(response, USER_UPDATE_SCHEMA)
        assert_request_echoed_in_response(UPDATE_USER_PAYLOAD, response)
        expect_iso_timestamp(as_object(response.body)["updatedAt"])

    def test_tc_reqres_015_delete_user(self) -> None:
        """TC-REQRES-015 — DELETE /api/users/{id} returns 204."""
        user_id = require_created_user_id()
        response = delete(user_path(user_id))

        assert_status(response, 204)
        assert_response_time(response)
        assert response.text == ""
        assert response.body is None
