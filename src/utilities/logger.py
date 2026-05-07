"""Project-wide logger.

Thin wrapper over the stdlib ``logging`` module so every helper, page object,
test, and reporter logs in a consistent format. Output goes to stdout with a
secondary copy written to ``test-logs/<date>.log`` for archival.
"""

from __future__ import annotations

import logging
import sys
from datetime import datetime
from pathlib import Path
from typing import Final

_LOG_DIR: Final[Path] = Path(__file__).resolve().parents[2] / "test-logs"
_LOG_FORMAT: Final[str] = "%(asctime)s | [%(levelname)s] | %(message)s"
_DATE_FORMAT: Final[str] = "%Y-%m-%d %H:%M:%S"


def _build_logger() -> logging.Logger:
    logger = logging.getLogger("mobile-automation")
    if logger.handlers:
        return logger
    logger.setLevel(logging.INFO)
    formatter = logging.Formatter(_LOG_FORMAT, datefmt=_DATE_FORMAT)

    stream = logging.StreamHandler(stream=sys.stdout)
    stream.setFormatter(formatter)
    logger.addHandler(stream)

    try:
        _LOG_DIR.mkdir(parents=True, exist_ok=True)
        log_file = _LOG_DIR / f"{datetime.now().strftime('%Y-%m-%d')}.log"
        file_handler = logging.FileHandler(log_file, encoding="utf-8")
        file_handler.setFormatter(formatter)
        logger.addHandler(file_handler)
    except OSError:
        # Fall back to stdout-only on a read-only FS / permission error.
        pass

    logger.propagate = False
    return logger


log = _build_logger()
