"""JSON mapping store — mirrors testrail/mappingStore/mappingStore.js."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any


class MappingStore:
    def __init__(self, mapping_file: Path, run_context_file: Path) -> None:
        self.mapping_file = mapping_file
        self.run_context_file = run_context_file

    def load_mapping(self) -> dict[str, int]:
        return self._read_json(self.mapping_file, {})

    def save_mapping(self, mapping: dict[str, int]) -> None:
        self._write_json(self.mapping_file, mapping)

    def load_run_context(self) -> dict[str, Any]:
        return self._read_json(self.run_context_file, {})

    def save_run_context(self, run_context: dict[str, Any]) -> None:
        self._write_json(self.run_context_file, run_context)

    def _read_json(self, path: Path, fallback: Any) -> Any:
        if not path.exists():
            return fallback
        return json.loads(path.read_text(encoding="utf-8"))

    def _write_json(self, path: Path, data: Any) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
