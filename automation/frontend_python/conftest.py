"""Playwright + integration plugins for pytest."""

from __future__ import annotations

import logging
import sys
from pathlib import Path

import pytest

_ROOT = Path(__file__).resolve().parent
if str(_ROOT) not in sys.path:
    sys.path.insert(0, str(_ROOT))

pytest_plugins = ["pytest_playwright", "plugins.integrations"]

logging.basicConfig(level=logging.INFO)


@pytest.fixture(scope="session")
def browser_context_args(browser_context_args: dict) -> dict:
    """Propagate base URL from settings when E2E_BASE_URL / BASE_URL is set."""
    try:
        from settings import e2e_base_url

        return {**browser_context_args, "base_url": e2e_base_url()}
    except RuntimeError:
        return browser_context_args
