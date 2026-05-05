"""JSON Schema validation helper."""
from __future__ import annotations

import json
import pathlib
from typing import Any

import jsonschema

_SCHEMAS_DIR = pathlib.Path(__file__).resolve().parent.parent / "schemas"


def validate_schema(instance: Any, schema_filename: str) -> None:
    """Validate *instance* against a schema file under ``automation/api/schemas/``."""
    schema_path = _SCHEMAS_DIR / schema_filename
    with schema_path.open() as fh:
        schema = json.load(fh)
    jsonschema.validate(instance=instance, schema=schema)
