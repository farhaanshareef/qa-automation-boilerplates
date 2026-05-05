"""Mobile pytest setup.

Adds the layer root to ``sys.path`` so ``from settings import ...`` works, and
loads environment variables from a local ``.env`` (not committed) so adopters
can supply ``APPIUM_URL``, app capabilities, and any optional credentials once
and have every test pick them up. See
``.cursor/rules/secrets-and-env.rules.mdc`` (§1a — base URLs from .env).

Search order for ``.env``:
    1. ``automation/mobile/.env``                (preferred — module-local)
    2. ``automation/mobile/.env.local``          (developer override)
    3. ``automation/shared/config/.env``         (cross-suite shared)
    4. repo root ``.env``                        (last resort)
"""

from __future__ import annotations

import sys
from pathlib import Path

_ROOT = Path(__file__).resolve().parent
if str(_ROOT) not in sys.path:
    sys.path.insert(0, str(_ROOT))

try:
    from dotenv import load_dotenv  # type: ignore[import-not-found]
except ImportError:  # pragma: no cover - dependency may not be installed yet
    load_dotenv = None  # type: ignore[assignment]

if load_dotenv is not None:
    _candidates = [
        _ROOT / ".env",
        _ROOT / ".env.local",
        _ROOT.parent / "shared" / "config" / ".env",
        _ROOT.parent.parent / ".env",
    ]
    for _env_path in _candidates:
        if _env_path.is_file():
            load_dotenv(dotenv_path=_env_path, override=False)
