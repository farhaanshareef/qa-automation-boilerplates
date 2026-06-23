"""Reqres auth API tests."""
from __future__ import annotations

import pytest

from all_endpoints.auth_endpoints import AUTH_REGISTER
from payloads.auth import REGISTER_VALID
from utils.assertions.auth_assertions import assert_register_success
from utils.assertions.core_assertions import (
    assert_json_content_type,
    assert_response_time,
    assert_schema,
    assert_status,
)
from utils.http.request_handler import post
from utils.schema_catalog import AUTH_SUCCESS_SCHEMA

pytestmark = pytest.mark.live


@pytest.mark.smoke
def test_tc_reqres_020_register_valid() -> None:
    """TC-REQRES-020 — POST /api/register with valid credentials succeeds."""
    response = post(AUTH_REGISTER, body=REGISTER_VALID)

    assert_status(response, 200)
    assert_response_time(response)
    assert_json_content_type(response)
    assert_schema(response, AUTH_SUCCESS_SCHEMA)
    assert_register_success(response.body)
