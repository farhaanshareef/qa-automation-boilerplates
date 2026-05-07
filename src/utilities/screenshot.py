"""On-failure screenshot helper, invoked from the conftest ``pytest_runtest_makereport`` hook."""

from __future__ import annotations

import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from src.reporting.env_loader import project_root
from src.utilities.logger import log

_SCREENSHOT_DIR = project_root() / "test-screenshots"


def _safe(token: str) -> str:
    return re.sub(r"[^A-Za-z0-9._-]+", "_", token).strip("_")


def take_failure_screenshot(driver: Any, test_name: str) -> Path | None:
    """Save a PNG snapshot for ``test_name``. Returns the path written."""
    if driver is None:
        return None
    try:
        _SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
        ts = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H-%M-%S-%f")[:-3]
        filename = f"{ts}__{_safe(test_name)}__FAILED.png"
        target = _SCREENSHOT_DIR / filename
        driver.save_screenshot(str(target))
        log.info(f"Screenshot saved: {target}")
        return target
    except Exception as err:  # noqa: BLE001 - intentionally broad; never let screenshot fail the test
        log.warning(f"Failed to capture screenshot for {test_name}: {err}")
        return None
