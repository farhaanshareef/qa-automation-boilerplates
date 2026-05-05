"""Reqres.in — single user GET endpoints.

Covers TC-REQRES-005..008.
Spec: FR-02, FR-03; documents/input/SPEC-REQRES_API.md §2.1, §3.1, §5.
"""
from __future__ import annotations

from utils.assertions import assert_json_content_type, assert_response_time
from utils.reqres import fresh_client, requires_live_reqres
from utils.schema import validate_schema


@requires_live_reqres
def test_tc_reqres_005_get_user_id_2() -> None:
    """TC-REQRES-005 — GET /api/users/2 returns canonical schema (FR-02)."""
    r = fresh_client().get_user(2)

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert_json_content_type(r)

    body = r.json()
    validate_schema(body, "reqres_user_get.schema.json")

    data = body["data"]
    assert data["id"] == 2
    assert data["email"] == "janet.weaver@reqres.in"
    assert data["first_name"] == "Janet"
    assert data["last_name"] == "Weaver"
    assert data["avatar"], "avatar should be a non-empty URL"

    assert "support" in body
    assert "url" in body["support"]


@requires_live_reqres
def test_tc_reqres_006_get_user_min_id() -> None:
    """TC-REQRES-006 — GET /api/users/1 boundary minimum valid id (FR-02)."""
    r = fresh_client().get_user(1)

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)

    body = r.json()
    validate_schema(body, "reqres_user_get.schema.json")
    assert body["data"]["id"] == 1


@requires_live_reqres
def test_tc_reqres_007_get_user_max_id() -> None:
    """TC-REQRES-007 — GET /api/users/12 boundary maximum valid id (FR-02)."""
    r = fresh_client().get_user(12)

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)

    body = r.json()
    validate_schema(body, "reqres_user_get.schema.json")
    assert body["data"]["id"] == 12


@requires_live_reqres
def test_tc_reqres_008_get_user_not_found() -> None:
    """TC-REQRES-008 — GET /api/users/23 returns 404 for unknown user (FR-03)."""
    r = fresh_client().get_user(23)

    assert r.status_code == 404, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert_json_content_type(r)

    body = r.json()
    assert body == {}, f"Expected empty body {{}}, got: {body}"
