"""Shared (cross-platform) fixtures."""

from __future__ import annotations

import pytest

from src.utilities.appium.user_simulations import UserSimulations


@pytest.fixture()
def appium(driver) -> UserSimulations:
    """Helper fixture — every test gets a ready-to-use ``UserSimulations``.

    Tests pull this in via ``def test_xxx(appium):``. The underlying ``driver``
    fixture is provided per-platform in ``tests/android/conftest.py`` and
    ``tests/ios/conftest.py`` so the same helper works on both.
    """
    return UserSimulations(driver)


@pytest.fixture()
def unique_string() -> str:
    """A fresh random string per test (mirrors the JS suite's ``generateUniqueString``)."""
    return UserSimulations.generate_unique_string()
