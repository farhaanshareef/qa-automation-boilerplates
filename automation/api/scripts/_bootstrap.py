"""Shared bootstrap for ``automation/api/scripts/*.py``.

Sets ``sys.path`` so the scripts can ``import testrail.…`` / ``cqm.…`` and
loads ``.env`` via ``python-dotenv`` exactly the way ``conftest.py`` does.
"""
from __future__ import annotations

import pathlib
import sys

import dotenv

API_ROOT = pathlib.Path(__file__).resolve().parent.parent

if str(API_ROOT) not in sys.path:
    sys.path.insert(0, str(API_ROOT))

_ENV_CANDIDATES = (
    API_ROOT / ".env",
    API_ROOT / ".env.local",
    API_ROOT.parent / "shared" / "config" / ".env",
    API_ROOT.parent.parent / ".env",
)
for _candidate in _ENV_CANDIDATES:
    if _candidate.is_file():
        dotenv.load_dotenv(_candidate)
        break
