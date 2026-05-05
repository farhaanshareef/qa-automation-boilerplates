"""Validates parsed markdown cases — mirrors testrail/mdParser/testCaseSchemaValidator.js."""

from __future__ import annotations

from .markdown_parser import ParsedTestCase


class TestCaseSchemaValidator:
    def validate_all(self, test_cases: list[ParsedTestCase]) -> None:
        if not test_cases:
            raise ValueError("No test cases found in markdown file.")
        for tc in test_cases:
            self.validate(tc)

    def validate(self, test_case: ParsedTestCase) -> None:
        missing: list[str] = []
        if not test_case.case_id:
            missing.append("caseId")
        if not test_case.title:
            missing.append("title")
        if not test_case.module:
            missing.append("module")
        if not test_case.steps:
            missing.append("steps")
        if not test_case.expected_result:
            missing.append("expectedResult")
        if missing:
            cid = test_case.case_id or "(unknown)"
            raise ValueError(f"Invalid test case {cid}: missing {', '.join(missing)}")
