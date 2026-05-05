"""Parity with assertions/adminAssertions.js."""

from __future__ import annotations

from playwright.sync_api import expect


class AdminAssertions:
    @staticmethod
    def assert_user_management_loaded(admin_page: object) -> None:
        assert admin_page.is_admin_user_management_loaded()
        expect(admin_page.search_username_input).to_be_visible()
        expect(admin_page.search_button).to_be_visible()

    @staticmethod
    def assert_search_result_visible(admin_page: object, username: str) -> None:
        expect(admin_page.result_row_by_username(username)).to_be_visible()
        expect(admin_page.edit_button_for_username(username)).to_be_visible()

    @staticmethod
    def assert_edit_user_form_loaded(admin_page: object) -> None:
        expect(admin_page.edit_username_input).to_be_visible()
        expect(admin_page.save_button).to_be_visible()

    @staticmethod
    def assert_user_updated(admin_page: object) -> None:
        assert admin_page.is_user_updated()
        expect(admin_page.success_toast).to_be_visible()
