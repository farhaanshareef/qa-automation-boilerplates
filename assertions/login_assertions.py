"""Parity with assertions/loginAssertions.js."""

from __future__ import annotations

from playwright.sync_api import Page, expect

from config.constants import DASHBOARD_URL_PATTERN


class LoginAssertions:
    @staticmethod
    def assert_login_page_displayed(login_page: object) -> None:
        expect(login_page.username_input).to_be_visible()
        expect(login_page.password_input).to_be_visible()
        expect(login_page.login_button).to_be_visible()

    @staticmethod
    def assert_dashboard_loaded(login_page: object, page: Page) -> None:
        expect(page).to_have_url(DASHBOARD_URL_PATTERN)
        assert login_page.is_dashboard_loaded()
