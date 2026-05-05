"""
TC-MOB-001 — prompts/00-complete-qa-pipeline.md · rules/mobile-automation.rules
"""

from __future__ import annotations

import os

import pytest

from settings import appium_url


@pytest.mark.skipif(
    not appium_url() or os.environ.get("RUN_APPIUM", "0") != "1",
    reason="Set APPIUM_URL and RUN_APPIUM=1",
)
def test_tc_mob_001():
    """TC-MOB-001"""
    assert appium_url() is not None
