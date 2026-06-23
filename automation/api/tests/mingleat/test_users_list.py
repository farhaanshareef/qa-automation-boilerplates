"""Mingleat users API tests — GET /api/v1/users server-side list/sort/search."""
from __future__ import annotations

import pytest

from config.mingleat_users_constants import (
    MINGLEAT_FIRST_PAGE,
    MINGLEAT_INVALID_PAGE_SIZE,
    MINGLEAT_KNOWN_ROLE_ID,
    MINGLEAT_PAGE_SIZE_DEFAULT,
    MINGLEAT_PAGE_SIZE_LARGE,
    MINGLEAT_PAGE_SIZE_MEDIUM,
    MINGLEAT_SEARCH_HIT,
    MINGLEAT_SEARCH_MISS,
    MINGLEAT_SECOND_PAGE,
    MINGLEAT_SORT_ASC,
    MINGLEAT_SORT_BY_NAME,
    MINGLEAT_SORT_DESC,
    MINGLEAT_STATUS_ACTIVE,
    MINGLEAT_STATUS_SUSPENDED,
    MINGLEAT_UNKNOWN_ROLE_IDS,
)
from helpers.mingleat_users_helpers import mingleat_users_list_path, mingleat_users_list_query
from settings import mingleat_skip_reason, mingleat_suite_enabled
from utils.assertions.core_assertions import (
    assert_json_content_type,
    assert_response_time,
    assert_schema,
    assert_status,
)
from utils.assertions.mingleat_users_assertions import (
    assert_mingleat_empty_search,
    assert_mingleat_items_have_status,
    assert_mingleat_pagination,
    assert_mingleat_search_results,
    assert_mingleat_server_sorted_by_name,
    assert_mingleat_validation_error,
)
from utils.http.mingleat_request_handler import mingleat_get
from utils.schema_catalog import MINGLEAT_USERS_LIST_SCHEMA

pytestmark = [
    pytest.mark.mingleat,
    pytest.mark.skipif(not mingleat_suite_enabled(), reason=mingleat_skip_reason() or "Mingleat suite disabled"),
]


@pytest.mark.smoke
def test_tc_ming_001_default_pagination() -> None:
    """TC-MING-001 — page=1&pageSize=25 returns paginated list envelope."""
    response = mingleat_get(mingleat_users_list_path(), query=mingleat_users_list_query())

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, MINGLEAT_USERS_LIST_SCHEMA)
    listed = assert_mingleat_pagination(
        response.body,
        {"page": MINGLEAT_FIRST_PAGE, "pageSize": MINGLEAT_PAGE_SIZE_DEFAULT, "minItemCount": 1, "maxItemCount": MINGLEAT_PAGE_SIZE_DEFAULT},
    )
    assert listed["totalRecords"] > 0
    assert listed["totalPages"] >= 1


@pytest.mark.regression
def test_tc_ming_002_page_two() -> None:
    """TC-MING-002 — page=2&pageSize=25 returns second page slice."""
    response = mingleat_get(
        mingleat_users_list_path(),
        query=mingleat_users_list_query(page=MINGLEAT_SECOND_PAGE, page_size=MINGLEAT_PAGE_SIZE_DEFAULT),
    )

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, MINGLEAT_USERS_LIST_SCHEMA)
    assert_mingleat_pagination(
        response.body,
        {"page": MINGLEAT_SECOND_PAGE, "pageSize": MINGLEAT_PAGE_SIZE_DEFAULT, "minItemCount": 1, "maxItemCount": MINGLEAT_PAGE_SIZE_DEFAULT},
    )


@pytest.mark.regression
def test_tc_ming_003_page_size_50() -> None:
    """TC-MING-003 — pageSize=50 is honoured server-side."""
    response = mingleat_get(
        mingleat_users_list_path(),
        query=mingleat_users_list_query(page_size=MINGLEAT_PAGE_SIZE_MEDIUM),
    )

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, MINGLEAT_USERS_LIST_SCHEMA)
    assert_mingleat_pagination(response.body, {"pageSize": MINGLEAT_PAGE_SIZE_MEDIUM, "maxItemCount": MINGLEAT_PAGE_SIZE_MEDIUM})


@pytest.mark.regression
def test_tc_ming_004_page_size_100() -> None:
    """TC-MING-004 — pageSize=100 is honoured server-side."""
    response = mingleat_get(
        mingleat_users_list_path(),
        query=mingleat_users_list_query(page_size=MINGLEAT_PAGE_SIZE_LARGE),
    )

    assert_status(response, 200)
    assert_response_time(response, 10_000)
    assert_json_content_type(response)
    assert_schema(response, MINGLEAT_USERS_LIST_SCHEMA)
    assert_mingleat_pagination(response.body, {"pageSize": MINGLEAT_PAGE_SIZE_LARGE, "maxItemCount": MINGLEAT_PAGE_SIZE_LARGE})


@pytest.mark.regression
def test_tc_ming_005_sort_name_asc() -> None:
    """TC-MING-005 — sortBy=name&sortOrder=asc sorts by fullName ascending."""
    response = mingleat_get(
        mingleat_users_list_path(),
        query=mingleat_users_list_query(sort_by=MINGLEAT_SORT_BY_NAME, sort_order=MINGLEAT_SORT_ASC),
    )

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, MINGLEAT_USERS_LIST_SCHEMA)
    assert_mingleat_server_sorted_by_name(response.body, MINGLEAT_SORT_ASC)


@pytest.mark.regression
def test_tc_ming_006_sort_name_desc() -> None:
    """TC-MING-006 — sortBy=name&sortOrder=desc sorts by fullName descending."""
    response = mingleat_get(
        mingleat_users_list_path(),
        query=mingleat_users_list_query(sort_by=MINGLEAT_SORT_BY_NAME, sort_order=MINGLEAT_SORT_DESC),
    )

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, MINGLEAT_USERS_LIST_SCHEMA)
    assert_mingleat_server_sorted_by_name(response.body, MINGLEAT_SORT_DESC)


@pytest.mark.regression
def test_tc_ming_007_search_hit() -> None:
    """TC-MING-007 — q=Farhan returns matching users only."""
    response = mingleat_get(
        mingleat_users_list_path(),
        query=mingleat_users_list_query(q=MINGLEAT_SEARCH_HIT),
    )

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, MINGLEAT_USERS_LIST_SCHEMA)
    listed = assert_mingleat_search_results(response.body, MINGLEAT_SEARCH_HIT)
    assert listed["totalRecords"] >= 1


@pytest.mark.regression
def test_tc_ming_008_search_miss() -> None:
    """TC-MING-008 — q=sarah returns empty items with zero totals."""
    response = mingleat_get(
        mingleat_users_list_path(),
        query=mingleat_users_list_query(q=MINGLEAT_SEARCH_MISS),
    )

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, MINGLEAT_USERS_LIST_SCHEMA)
    assert_mingleat_empty_search(response.body)


@pytest.mark.regression
def test_tc_ming_009_status_active() -> None:
    """TC-MING-009 — statuses=ACTIVE returns only ACTIVE users."""
    response = mingleat_get(
        mingleat_users_list_path(),
        query=mingleat_users_list_query(statuses=MINGLEAT_STATUS_ACTIVE),
    )

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, MINGLEAT_USERS_LIST_SCHEMA)
    assert_mingleat_items_have_status(response.body, MINGLEAT_STATUS_ACTIVE)


@pytest.mark.regression
def test_tc_ming_010_statuses_combined() -> None:
    """TC-MING-010 — statuses=ACTIVE,SUSPENDED accepts combined status filter."""
    response = mingleat_get(
        mingleat_users_list_path(),
        query=mingleat_users_list_query(statuses=[MINGLEAT_STATUS_ACTIVE, MINGLEAT_STATUS_SUSPENDED]),
    )

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, MINGLEAT_USERS_LIST_SCHEMA)
    listed = assert_mingleat_pagination(response.body, {"minItemCount": 1})
    allowed = {MINGLEAT_STATUS_ACTIVE, MINGLEAT_STATUS_SUSPENDED}
    assert all(item["status"] in allowed for item in listed["items"])


@pytest.mark.regression
def test_tc_ming_011_role_ids_unknown() -> None:
    """TC-MING-011 — roleIds with unknown UUIDs returns empty result set."""
    response = mingleat_get(
        mingleat_users_list_path(),
        query=mingleat_users_list_query(role_ids=MINGLEAT_UNKNOWN_ROLE_IDS),
    )

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, MINGLEAT_USERS_LIST_SCHEMA)
    assert_mingleat_empty_search(response.body)


@pytest.mark.regression
def test_tc_ming_012_role_ids_known() -> None:
    """TC-MING-012 — roleIds with known role id returns matching users."""
    response = mingleat_get(
        mingleat_users_list_path(),
        query=mingleat_users_list_query(role_ids=MINGLEAT_KNOWN_ROLE_ID),
    )

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, MINGLEAT_USERS_LIST_SCHEMA)
    listed = assert_mingleat_pagination(response.body, {"minItemCount": 1})
    for item in listed["items"]:
        assert item["role"]["id"] == MINGLEAT_KNOWN_ROLE_ID


@pytest.mark.regression
def test_tc_ming_013_combined_query() -> None:
    """TC-MING-013 — combined q, roleIds, statuses, sort and pagination params."""
    response = mingleat_get(
        mingleat_users_list_path(),
        query=mingleat_users_list_query(
            q=MINGLEAT_SEARCH_MISS,
            role_ids=MINGLEAT_UNKNOWN_ROLE_IDS,
            statuses=[MINGLEAT_STATUS_ACTIVE, MINGLEAT_STATUS_SUSPENDED],
            sort_by=MINGLEAT_SORT_BY_NAME,
            sort_order=MINGLEAT_SORT_ASC,
            page=MINGLEAT_FIRST_PAGE,
            page_size=MINGLEAT_PAGE_SIZE_DEFAULT,
        ),
    )

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, MINGLEAT_USERS_LIST_SCHEMA)
    assert_mingleat_empty_search(response.body)


@pytest.mark.regression
def test_tc_ming_014_invalid_page_size() -> None:
    """TC-MING-014 — invalid pageSize returns 400 validation error."""
    response = mingleat_get(
        mingleat_users_list_path(),
        query=mingleat_users_list_query(page_size=MINGLEAT_INVALID_PAGE_SIZE),
    )

    assert_status(response, 400)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_mingleat_validation_error(response.body)
