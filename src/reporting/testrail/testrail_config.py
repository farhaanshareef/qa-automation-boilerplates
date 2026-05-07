"""Env-driven TestRail config — all values come from .env / OS environment."""

from __future__ import annotations

from dataclasses import dataclass

from src.reporting.env_loader import env, env_bool, project_root

DEFAULT_MAPPING_FILE = project_root() / "testrail" / "case_mapping.json"
DEFAULT_RUN_CONTEXT_FILE = project_root() / "testrail" / "run_context.json"


@dataclass(frozen=True)
class TestRailConfig:
    enabled: bool
    url: str | None
    username: str | None
    password: str | None
    project_id: str | None
    project_name: str
    run_name: str
    environment: str
    test_cases_file: str
    template_id: str | None
    custom_qaname: str | None
    custom_executionername: str | None


def load() -> TestRailConfig:
    return TestRailConfig(
        enabled=env_bool("TESTRAIL_INTEGRATION", False),
        url=env("TESTRAIL_URL"),
        username=env("TESTRAIL_USERNAME"),
        password=env("TESTRAIL_PASSWORD"),
        project_id=env("TESTRAIL_PROJECT_ID"),
        project_name=env("TESTRAIL_PROJECT_NAME", "Mobile Automation"),
        run_name=env("TESTRAIL_RUN_NAME", "Mobile pytest Automated Run"),
        environment=env("TESTRAIL_ENVIRONMENT", "local"),
        test_cases_file=env("TESTRAIL_TESTCASES_FILE", "testrail/testcases.md"),
        template_id=env("TESTRAIL_TEMPLATE_ID"),
        custom_qaname=env("TESTRAIL_CUSTOM_QANAME"),
        custom_executionername=env("TESTRAIL_CUSTOM_EXECUTIONERNAME"),
    )


def has_required(cfg: TestRailConfig) -> bool:
    return all([cfg.url, cfg.username, cfg.password, cfg.project_id])
