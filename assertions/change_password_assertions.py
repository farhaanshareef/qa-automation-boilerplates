"""Parity with assertions/changePasswordAssertions.js."""

from __future__ import annotations

from playwright.sync_api import expect


class ChangePasswordAssertions:
    @staticmethod
    def assert_change_password_page_loaded(change_password_page: object) -> None:
        assert change_password_page.is_change_password_page_loaded()
        expect(change_password_page.current_password_input).to_be_visible()
        expect(change_password_page.new_password_input).to_be_visible()
        expect(change_password_page.confirm_password_input).to_be_visible()

    @staticmethod
    def assert_password_updated(change_password_page: object) -> None:
        assert change_password_page.is_password_updated()
        expect(change_password_page.success_toast).to_be_visible()
