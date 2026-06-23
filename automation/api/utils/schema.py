"""Backward-compatible schema validation helper."""
from __future__ import annotations

from typing import Any

from utils.assertions.core_assertions import validate_schema as _validate_schema
from utils.schema_catalog import load_schema

_LEGACY_MAP = {
    "reqres_users_list.schema.json": "users/reqres_users_list.schema.json",
    "reqres_user_get.schema.json": "users/reqres_user_get.schema.json",
    "reqres_user_create.schema.json": "users/reqres_user_create.schema.json",
    "reqres_user_update.schema.json": "users/reqres_user_update.schema.json",
    "reqres_register_success.schema.json": "auth/reqres_auth_success.schema.json",
    "reqres_login_success.schema.json": "auth/reqres_auth_success.schema.json",
}


def validate_schema(body: Any, schema_filename: str) -> None:
    relative = _LEGACY_MAP.get(schema_filename, schema_filename)
    _validate_schema(body, load_schema(relative))
