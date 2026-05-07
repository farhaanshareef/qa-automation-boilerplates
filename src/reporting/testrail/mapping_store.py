"""Read/write helpers for ``case_mapping.json`` and ``run_context.json``."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any


class MappingStore:
    """Read + write the two TestRail state files.

    ``case_mapping.json`` is committed (``TC-MOBILE-001 -> 2712733``).
    ``run_context.json`` is per-machine (gitignored) and stores the active
    TestRail run id created by ``scripts/testrail_create_run.py``.
    """

    def __init__(self, mapping_path: Path, run_context_path: Path) -> None:
        self.mapping_path = mapping_path
        self.run_context_path = run_context_path

    # ---- mapping ------------------------------------------------------

    def load_mapping(self) -> dict[str, int]:
        if not self.mapping_path.exists():
            return {}
        try:
            data = json.loads(self.mapping_path.read_text(encoding="utf-8") or "{}")
        except json.JSONDecodeError:
            return {}
        return {str(k): int(v) for k, v in data.items()}

    def save_mapping(self, mapping: dict[str, int]) -> None:
        self.mapping_path.parent.mkdir(parents=True, exist_ok=True)
        # sort_keys for stable diffs in code review.
        self.mapping_path.write_text(
            json.dumps(mapping, indent=2, sort_keys=True) + "\n",
            encoding="utf-8",
        )

    # ---- run context --------------------------------------------------

    def load_run_context(self) -> dict[str, Any] | None:
        if not self.run_context_path.exists():
            return None
        try:
            return json.loads(self.run_context_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            return None

    def save_run_context(self, ctx: dict[str, Any]) -> None:
        self.run_context_path.parent.mkdir(parents=True, exist_ok=True)
        self.run_context_path.write_text(
            json.dumps(ctx, indent=2) + "\n",
            encoding="utf-8",
        )
