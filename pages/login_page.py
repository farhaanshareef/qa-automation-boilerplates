"""Parity with pages/LoginPage.js."""

from __future__ import annotations

from playwright.sync_api import Locator, Page

from config.constants import DASHBOARD_URL_PATTERN, ROUTES
from locators.login_page_locators import LOGIN_PAGE_LOCATORS
from pages.base_page import BasePage


class LoginPage(BasePage):
    def __init__(self, page: Page) -> None:
        super().__init__(page)
        loc = LOGIN_PAGE_LOCATORS
        self.username_input: Locator = page.get_by_placeholder(loc["username_placeholder"])
        self.password_input: Locator = page.get_by_placeholder(loc["password_placeholder"])
        self.login_button: Locator = page.get_by_role("button", name=loc["login_button_name"])

    def navigate(self) -> None:
        self.goto(ROUTES["login_path"])
        self.wait_utils.wait_for_visible(self.username_input)

    def enter_username(self, username: str) -> None:
        self.element_actions.fill(self.username_input, username)

    def enter_password(self, password: str) -> None:
        self.element_actions.fill(self.password_input, password)

    def click_login(self) -> None:
        self.element_actions.click(self.login_button)

    def login_as(self, username: str, password: str) -> None:
        self.enter_username(username)
        self.enter_password(password)
        self.click_login()

    def is_dashboard_loaded(self) -> bool:
        self.wait_utils.wait_for_url(DASHBOARD_URL_PATTERN)
        return ROUTES["dashboard_url_fragment"] in self.page.url
