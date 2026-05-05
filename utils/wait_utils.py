"""Waits — parity with utils/waitUtils.js."""

from __future__ import annotations

from typing import Pattern

from playwright.sync_api import Locator, Page

from config.constants import DEFAULT_NAVIGATION_TIMEOUT_MS, DEFAULT_TIMEOUT_MS


class WaitUtils:
    def __init__(self, page: Page) -> None:
        self._page = page

    def wait_for_page_ready(self) -> None:
        self._page.wait_for_load_state("domcontentloaded", timeout=DEFAULT_NAVIGATION_TIMEOUT_MS)

    def wait_for_visible(self, locator: Locator) -> None:
        locator.wait_for(state="visible", timeout=DEFAULT_TIMEOUT_MS)

    def wait_for_url(self, url_pattern: str | Pattern[str]) -> None:
        self._page.wait_for_url(url_pattern, timeout=DEFAULT_NAVIGATION_TIMEOUT_MS)
