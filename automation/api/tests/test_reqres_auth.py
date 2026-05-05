"""Reqres.in — auth endpoints (register + login).

Covers TC-REQRES-020..024.
Spec: FR-11..FR-15; documents/input/SPEC-REQRES_API.md §2.3, §3.5, §3.6.
"""
from __future__ import annotations

from payloads.reqres_payloads import (
    LOGIN_MISSING_PASSWORD,
    LOGIN_VALID,
    REGISTER_MISSING_PASSWORD,
    REGISTER_UNKNOWN_EMAIL,
    REGISTER_VALID,
)
from utils.assertions import assert_json_content_type, assert_response_time
from utils.reqres import fresh_client, requires_live_reqres
from utils.schema import validate_schema


@requires_live_reqres
def test_tc_reqres_020_register_success() -> None:
    """TC-REQRES-020 — POST /api/register with valid credentials succeeds (FR-11)."""
    r = fresh_client().register(REGISTER_VALID)

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert_json_content_type(r)

    body = r.json()
    validate_schema(body, "reqres_register_success.schema.json")

    assert body["id"] == 4, f"Expected id=4, got {body['id']}"
    assert body["token"], "Token should be non-empty"


@requires_live_reqres
def test_tc_reqres_021_register_missing_password() -> None:
    """TC-REQRES-021 — POST /api/register missing password returns 400 (FR-12)."""
    r = fresh_client().register(REGISTER_MISSING_PASSWORD)

    assert r.status_code == 400, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert_json_content_type(r)

    body = r.json()
    validate_schema(body, "reqres_validation_error.schema.json")
    assert body["error"] == "Missing password", f"Unexpected error: {body['error']}"
    assert "id" not in body, f"Failure response should not contain 'id': {body}"
    assert "token" not in body, f"Failure response should not contain 'token': {body}"


@requires_live_reqres
def test_tc_reqres_022_register_unknown_email() -> None:
    """TC-REQRES-022 — POST /api/register with unknown email returns 400 (FR-13)."""
    r = fresh_client().register(REGISTER_UNKNOWN_EMAIL)

    assert r.status_code == 400, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert_json_content_type(r)

    body = r.json()
    validate_schema(body, "reqres_validation_error.schema.json")
    assert body["error"] == "Note: Only defined users succeed registration", (
        f"Unexpected error: {body['error']}"
    )


@requires_live_reqres
def test_tc_reqres_023_login_success() -> None:
    """TC-REQRES-023 — POST /api/login with valid credentials succeeds (FR-14)."""
    r = fresh_client().login(LOGIN_VALID)

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert_json_content_type(r)

    body = r.json()
    validate_schema(body, "reqres_login_success.schema.json")
    assert body["token"], "Token should be non-empty"


@requires_live_reqres
def test_tc_reqres_024_login_missing_password() -> None:
    """TC-REQRES-024 — POST /api/login missing password returns 400 (FR-15)."""
    r = fresh_client().login(LOGIN_MISSING_PASSWORD)

    assert r.status_code == 400, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert_json_content_type(r)

    body = r.json()
    validate_schema(body, "reqres_validation_error.schema.json")
    assert body["error"] == "Missing password", f"Unexpected error: {body['error']}"
    assert "token" not in body, f"Failure response should not contain 'token': {body}"
