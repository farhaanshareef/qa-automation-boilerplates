"""Application env accessors — parity with config/env.js (values from .env only)."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


def _require(name: str) -> str:
    value = (os.environ.get(name) or "").strip()
    if not value:
        raise RuntimeError(f"Missing required env var: {name}. Set it in .env")
    return value


def _repo_root() -> Path:
    return Path(__file__).resolve().parents[1]


def _resolve_resource(path_str: str) -> str:
    """Normalize Windows-style paths in .env to absolute paths under repo root."""
    normalized = path_str.replace("\\", "/")
    p = Path(normalized)
    if p.is_absolute():
        return str(p)
    return str(_repo_root() / p)


@dataclass(frozen=True)
class AppEnv:
    username: str
    password: str
    new_password: str
    admin_search_username: str
    admin_target_employee_name: str
    admin_updated_username: str
    pim_employee_first_name: str
    pim_employee_middle_name: str
    pim_employee_last_name: str
    pim_employee_id: str
    pim_employee_photo_path: str
    buzz_post_text: str
    buzz_photo_path: str


def load_app_env() -> AppEnv:
    return AppEnv(
        username=_require("ORANGEHRM_USERNAME"),
        password=_require("ORANGEHRM_PASSWORD"),
        new_password=_require("ORANGEHRM_NEW_PASSWORD"),
        admin_search_username=_require("ADMIN_SEARCH_USERNAME"),
        admin_target_employee_name=_require("ADMIN_TARGET_EMPLOYEE_NAME"),
        admin_updated_username=_require("ADMIN_UPDATED_USERNAME"),
        pim_employee_first_name=_require("PIM_EMPLOYEE_FIRST_NAME"),
        pim_employee_middle_name=_require("PIM_EMPLOYEE_MIDDLE_NAME"),
        pim_employee_last_name=_require("PIM_EMPLOYEE_LAST_NAME"),
        pim_employee_id=_require("PIM_EMPLOYEE_ID"),
        pim_employee_photo_path=_resolve_resource(_require("PIM_EMPLOYEE_PHOTO_PATH")),
        buzz_post_text=_require("BUZZ_POST_TEXT"),
        buzz_photo_path=_resolve_resource(_require("BUZZ_PHOTO_PATH")),
    )
