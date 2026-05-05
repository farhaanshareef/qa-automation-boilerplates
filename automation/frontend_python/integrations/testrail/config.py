"""TestRail paths and env — mirrors testrail/config/testrailConfig.js."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from paths import repo_root


@dataclass(frozen=True)
class TestRailPaths:
    mapping_file: Path
    run_context_file: Path
    test_cases_file: Path


def load_testrail_paths() -> TestRailPaths:
    root = repo_root()
    cases_name = (os.environ.get("TESTRAIL_TESTCASES_FILE") or "testcases.md").strip()
    return TestRailPaths(
        mapping_file=root / "testrail" / "mappingStore" / "caseMapping.json",
        run_context_file=root / "testrail" / "mappingStore" / "runContext.json",
        test_cases_file=(root / cases_name) if not os.path.isabs(cases_name) else Path(cases_name),
    )


def testrail_config_dict(paths: TestRailPaths) -> dict[str, str]:
    return {
        "url": (os.environ.get("TESTRAIL_URL") or "").strip().rstrip("/"),
        "username": (os.environ.get("TESTRAIL_USERNAME") or "").strip(),
        "password": (os.environ.get("TESTRAIL_PASSWORD") or "").strip(),
        "project_id": (os.environ.get("TESTRAIL_PROJECT_ID") or "").strip(),
        "project_name": (os.environ.get("TESTRAIL_PROJECT_NAME") or "").strip(),
        "run_name": (os.environ.get("TESTRAIL_RUN_NAME") or "Playwright Python Run").strip(),
        "environment": (os.environ.get("TESTRAIL_ENVIRONMENT") or "local").strip(),
        "test_cases_file": str(paths.test_cases_file),
    }


def testrail_enabled() -> bool:
    return (os.environ.get("TESTRAIL_INTEGRATION") or "false").strip().lower() in ("1", "true", "yes")
