"""Locator interactions — parity with utils/elementActions.js."""

from __future__ import annotations

from playwright.sync_api import Locator

from utils.wait_utils import WaitUtils


class ElementActions:
    def __init__(self, wait_utils: WaitUtils) -> None:
        self._wait = wait_utils

    def fill(self, locator: Locator, value: str) -> None:
        self._wait.wait_for_visible(locator)
        locator.fill(value)

    def click(self, locator: Locator) -> None:
        self._wait.wait_for_visible(locator)
        locator.click()
