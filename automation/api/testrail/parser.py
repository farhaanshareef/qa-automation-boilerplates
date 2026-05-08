"""Markdown test-case parser (port of api-js/testrail/mdParser/markdownTestCaseParser.cjs).

Parses ``automation/api/testcases.md`` blocks of the form::

    ## Test Case ID: TC-REQRES-NNN
    Title: ...
    Module: ...
    Actor: ...
    Label: ...
    Type: ...
    Priority: ...

    Steps:
    1. ...

    Expected Result:
    ...

    ---
"""
from __future__ import annotations

import pathlib
import re
from dataclasses import dataclass, field

_BLOCK_SPLIT = re.compile(r"^---$", re.MULTILINE)


@dataclass
class TestCase:
    """In-memory representation of one parsed markdown block."""

    case_id: str = ""
    title: str = ""
    description: str = ""
    module: str = ""
    actor: str = ""
    label: str = ""
    type: str = ""
    priority: str = ""
    steps: list[str] = field(default_factory=list)
    expected_result: str = ""

    def as_dict(self) -> dict[str, object]:
        return {
            "caseId": self.case_id,
            "title": self.title,
            "description": self.description,
            "module": self.module,
            "actor": self.actor,
            "label": self.label,
            "type": self.type,
            "priority": self.priority,
            "steps": self.steps,
            "expectedResult": self.expected_result,
        }


class MarkdownTestCaseParser:
    """Pure parser — no IO outside the explicit ``parse_file`` helper."""

    def parse_file(self, file_path: str | pathlib.Path) -> list[TestCase]:
        text = pathlib.Path(file_path).read_text(encoding="utf-8")
        return self.parse(text)

    def parse(self, content: str) -> list[TestCase]:
        blocks = [block.strip() for block in _BLOCK_SPLIT.split(content)]
        return [
            self._parse_block(block) for block in blocks if "## Test Case ID:" in block
        ]

    def _parse_block(self, block: str) -> TestCase:
        case = TestCase(
            case_id=self._extract_single_line(block, "Test Case ID"),
            title=self._extract_single_line(block, "Title"),
            description=self._extract_single_line(block, "Description"),
            module=self._extract_single_line(block, "Module"),
            actor=self._extract_single_line(block, "Actor"),
            label=self._extract_single_line(block, "Label"),
            type=self._extract_single_line(block, "Type"),
            priority=self._extract_single_line(block, "Priority"),
            steps=self._extract_list(block, "Steps"),
            expected_result=self._extract_text(block, "Expected Result"),
        )
        if not case.description:
            case.description = case.title
        return case

    @staticmethod
    def _extract_single_line(block: str, field_name: str) -> str:
        pattern = re.compile(
            rf"(?:^|\n)(?:##\s*)?{re.escape(field_name)}:\s*(.+)",
            re.IGNORECASE,
        )
        match = pattern.search(block)
        return match.group(1).strip() if match else ""

    def _extract_list(self, block: str, field_name: str) -> list[str]:
        section = self._extract_section(block, field_name)
        if not section:
            return []
        items: list[str] = []
        for line in section.split("\n"):
            cleaned = re.sub(r"^\d+\.\s*", "", line)
            cleaned = re.sub(r"^-\s*", "", cleaned).strip()
            if cleaned:
                items.append(cleaned)
        return items

    def _extract_text(self, block: str, field_name: str) -> str:
        return self._extract_section(block, field_name).strip()

    @staticmethod
    def _extract_section(block: str, field_name: str) -> str:
        # Match `<Field>:\n<body>` until the next `Field:` line or end-of-block.
        pattern = re.compile(
            rf"{re.escape(field_name)}:\s*\n([\s\S]*?)(?=\n[A-Za-z ]+:|$)",
            re.IGNORECASE,
        )
        match = pattern.search(block)
        return match.group(1).strip() if match else ""
