"""Layout smoke tests (no Playwright, no secrets)."""

from __future__ import annotations

from pathlib import Path

from paths import repo_root


def test_repo_root_contains_testrail_store() -> None:
    root = repo_root()
    store = root / "testrail" / "mappingStore"
    assert store.is_dir(), f"Expected {store} — set QA_REPO_ROOT if running outside repo"


def test_frontend_python_package_layout() -> None:
    pkg = Path(__file__).resolve().parents[1]
    assert (pkg / "integrations" / "testrail" / "client.py").is_file()
