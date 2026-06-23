"""Typed accessor for TestRail configuration loaded from ``automation/api/.env``.

Mirrors api-js/config/env.cjs and testrail/config/testrailConfig.cjs.
"""
from __future__ import annotations

import os
import pathlib
import re
from dataclasses import dataclass
from typing import Final

_API_ROOT: Final[pathlib.Path] = pathlib.Path(__file__).resolve().parent.parent
_TESTRAIL_DIR: Final[pathlib.Path] = pathlib.Path(__file__).resolve().parent
MAPPING_STORE_DIR: Final[pathlib.Path] = _TESTRAIL_DIR / "mappingStore"
DEFAULT_MAPPING_FILE: Final[pathlib.Path] = MAPPING_STORE_DIR / "caseMapping.json"
DEFAULT_RUN_CONTEXT_FILE: Final[pathlib.Path] = MAPPING_STORE_DIR / "runContext.json"

DEFAULT_PROJECT_NAME = "Reqres API Automation"
DEFAULT_RUN_NAME = "Reqres pytest Automated Run"
DEFAULT_ENVIRONMENT = "local"
DEFAULT_TESTCASES_FILE = "testrail/testcases.md"


def _trimmed(name: str) -> str:
    value = os.environ.get(name, "")
    return value.strip() if isinstance(value, str) else ""


def as_bool(value: str | None, *, fallback: bool = False) -> bool:
    if value is None or value == "":
        return fallback
    return value.strip().lower() in {"1", "true", "yes"}


_DIGIT_RE = re.compile(r"^\d+$")


def _optional_natural_number(env_key: str) -> int | None:
    raw = _trimmed(env_key)
    if not raw:
        return None
    if not _DIGIT_RE.fullmatch(raw):
        raise ValueError(
            f"{env_key} must be a non-negative integer (digits only). "
            "This is the TestRail dropdown option id, not a case id. "
            f"Got: {raw!r}"
        )
    return int(raw)


@dataclass
class TestRailConfig:
    """Frozen-ish snapshot of TestRail config (re-resolved each script run)."""

    enabled: bool
    url: str
    username: str
    password: str
    project_id: str
    project_name: str
    run_name: str
    environment: str
    test_cases_file: str
    mapping_file: pathlib.Path
    run_context_file: pathlib.Path
    custom_qaname_id: int | None
    template_id: int | None
    custom_executionername_id: int | None

    def missing_required(self) -> list[str]:
        keys = []
        if not self.url:
            keys.append("TESTRAIL_URL")
        if not self.username:
            keys.append("TESTRAIL_USERNAME")
        if not self.password:
            keys.append("TESTRAIL_PASSWORD")
        if not self.project_id:
            keys.append("TESTRAIL_PROJECT_ID")
        return keys


def load_testrail_config() -> TestRailConfig:
    return TestRailConfig(
        enabled=as_bool(os.environ.get("TESTRAIL_INTEGRATION")),
        url=_trimmed("TESTRAIL_URL"),
        username=_trimmed("TESTRAIL_USERNAME"),
        password=_trimmed("TESTRAIL_PASSWORD"),
        project_id=_trimmed("TESTRAIL_PROJECT_ID"),
        project_name=_trimmed("TESTRAIL_PROJECT_NAME") or DEFAULT_PROJECT_NAME,
        run_name=_trimmed("TESTRAIL_RUN_NAME") or DEFAULT_RUN_NAME,
        environment=_trimmed("TESTRAIL_ENVIRONMENT") or DEFAULT_ENVIRONMENT,
        test_cases_file=_trimmed("TESTRAIL_TESTCASES_FILE") or DEFAULT_TESTCASES_FILE,
        mapping_file=DEFAULT_MAPPING_FILE,
        run_context_file=DEFAULT_RUN_CONTEXT_FILE,
        custom_qaname_id=_optional_natural_number("TESTRAIL_CUSTOM_QANAME"),
        template_id=_optional_natural_number("TESTRAIL_TEMPLATE_ID"),
        custom_executionername_id=_optional_natural_number(
            "TESTRAIL_CUSTOM_EXECUTIONERNAME"
        ),
    )


def api_layer_root() -> pathlib.Path:
    return _API_ROOT
