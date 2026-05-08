"""Schema-style validation for parsed test cases (port of testCaseSchemaValidator.cjs)."""
from __future__ import annotations

from .parser import TestCase

REQUIRED_FIELDS = ("case_id", "title", "module", "steps", "expected_result")


class TestCaseSchemaValidator:
    """Raises ``ValueError`` for any case missing the importer-required fields."""

    def validate_all(self, test_cases: list[TestCase]) -> None:
        if not test_cases:
            raise ValueError("No test cases found in markdown file.")
        for case in test_cases:
            self.validate(case)

    @staticmethod
    def validate(case: TestCase) -> None:
        missing: list[str] = []
        for name in REQUIRED_FIELDS:
            value = getattr(case, name)
            if isinstance(value, list):
                if len(value) == 0:
                    missing.append(name)
            elif not value:
                missing.append(name)
        if missing:
            raise ValueError(
                f"Invalid test case {case.case_id or '(unknown)'}: missing {', '.join(missing)}"
            )
