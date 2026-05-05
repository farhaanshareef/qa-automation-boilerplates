"""Reqres.in — resources (unknown) endpoints.

Covers TC-REQRES-017..019.
Spec: FR-09, FR-10; documents/input/SPEC-REQRES_API.md §2.2.
"""
from __future__ import annotations

from utils.assertions import assert_json_content_type, assert_response_time
from utils.reqres import fresh_client, requires_live_reqres
from utils.schema import validate_schema


@requires_live_reqres
def test_tc_reqres_017_list_resources() -> None:
    """TC-REQRES-017 — GET /api/unknown returns paginated resource list (FR-09)."""
    r = fresh_client().list_resources()

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert_json_content_type(r)

    body = r.json()
    validate_schema(body, "reqres_resources_list.schema.json")

    assert isinstance(body["data"], list)
    assert len(body["data"]) > 0, "Resource list should not be empty"

    for item in body["data"]:
        for key in ("id", "name", "year", "color", "pantone_value"):
            assert key in item, f"Missing key '{key}' in resource: {item}"


@requires_live_reqres
def test_tc_reqres_018_get_resource() -> None:
    """TC-REQRES-018 — GET /api/unknown/2 returns single resource (FR-10)."""
    r = fresh_client().get_resource(2)

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert_json_content_type(r)

    body = r.json()
    validate_schema(body, "reqres_resource_get.schema.json")

    data = body["data"]
    assert data["id"] == 2
    assert isinstance(data["name"], str)
    assert isinstance(data["year"], int)
    assert isinstance(data["color"], str)
    assert isinstance(data["pantone_value"], str)


@requires_live_reqres
def test_tc_reqres_019_get_resource_not_found() -> None:
    """TC-REQRES-019 — GET /api/unknown/23 returns 404 for unknown resource (FR-10)."""
    r = fresh_client().get_resource(23)

    assert r.status_code == 404, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert_json_content_type(r)

    body = r.json()
    assert body == {}, f"Expected empty body {{}}, got: {body}"
