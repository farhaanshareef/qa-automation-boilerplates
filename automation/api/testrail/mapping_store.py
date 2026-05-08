"""JSON store for ``caseMapping.json`` and ``runContext.json``.

Port of api-js/testrail/mappingStore/mappingStore.cjs.
"""
from __future__ import annotations

import json
import pathlib
from typing import Any


class MappingStore:
    """Read/write helpers around the two JSON files."""

    def __init__(
        self,
        mapping_file: str | pathlib.Path,
        run_context_file: str | pathlib.Path,
    ) -> None:
        self.mapping_file = pathlib.Path(mapping_file)
        self.run_context_file = pathlib.Path(run_context_file)

    def load_mapping(self) -> dict[str, int]:
        return self._read_json(self.mapping_file, {})

    def save_mapping(self, mapping: dict[str, int]) -> None:
        self._write_json(self.mapping_file, mapping)

    def load_run_context(self) -> dict[str, Any]:
        return self._read_json(self.run_context_file, {})

    def save_run_context(self, run_context: dict[str, Any]) -> None:
        self._write_json(self.run_context_file, run_context)

    @staticmethod
    def _read_json(path: pathlib.Path, fallback: Any) -> Any:
        if not path.exists():
            return fallback
        return json.loads(path.read_text(encoding="utf-8"))

    @staticmethod
    def _write_json(path: pathlib.Path, data: Any) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        # Trailing newline matches the JS reference output.
        path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
