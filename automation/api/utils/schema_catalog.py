"""Load JSON Schema files from automation/api/schemas/."""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

_SCHEMA_ROOT = Path(__file__).resolve().parent.parent / "schemas"


@lru_cache(maxsize=32)
def load_schema(relative_path: str) -> dict:
    path = _SCHEMA_ROOT / relative_path
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


USERS_LIST_SCHEMA = load_schema("users/reqres_users_list.schema.json")
USER_GET_SCHEMA = load_schema("users/reqres_user_get.schema.json")
USER_CREATE_SCHEMA = load_schema("users/reqres_user_create.schema.json")
USER_UPDATE_SCHEMA = load_schema("users/reqres_user_update.schema.json")
AUTH_SUCCESS_SCHEMA = load_schema("auth/reqres_auth_success.schema.json")
MINGLEAT_USERS_LIST_SCHEMA = load_schema("mingleat/mingleat_users_list.schema.json")
