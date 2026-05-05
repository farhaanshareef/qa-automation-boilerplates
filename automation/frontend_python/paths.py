"""Repository layout helpers for TestRail mapping files (shared with Node kit)."""

from __future__ import annotations

import os
from pathlib import Path


def repo_root() -> Path:
    """Resolve repo root: env QA_REPO_ROOT, else ../../ from this package."""
    explicit = os.environ.get("QA_REPO_ROOT", "").strip()
    if explicit:
        return Path(explicit).resolve()
    # automation/frontend_python/paths.py -> parents[2] == repo root
    return Path(__file__).resolve().parents[2]
