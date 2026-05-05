"""Parity with pages/BasePage.js."""

from __future__ import annotations

from playwright.sync_api import Page

from config.constants import ROUTES
from utils.element_actions import ElementActions
from utils.wait_utils import WaitUtils


class BasePage:
    def __init__(self, page: Page) -> None:
        self.page = page
        self.wait_utils = WaitUtils(page)
        self.element_actions = ElementActions(self.wait_utils)

    def goto(self, path: str) -> None:
        self.page.goto(path)
        self.wait_utils.wait_for_page_ready()
