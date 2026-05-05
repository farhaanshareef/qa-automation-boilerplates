"""Root conftest — bootstrap for the API test suite.

* Adds ``automation/api/`` to ``sys.path`` so sibling packages resolve.
* Loads ``.env`` via ``python-dotenv``.
"""
from __future__ import annotations

import pathlib
import sys

import dotenv

_API_ROOT = pathlib.Path(__file__).resolve().parent

if str(_API_ROOT) not in sys.path:
    sys.path.insert(0, str(_API_ROOT))

_env_candidates = [
    _API_ROOT / ".env",
    _API_ROOT / ".env.local",
    _API_ROOT.parent / "shared" / "config" / ".env",
    _API_ROOT.parent.parent / ".env",
]
for candidate in _env_candidates:
    if candidate.is_file():
        dotenv.load_dotenv(candidate)
        break
