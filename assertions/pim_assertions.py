"""Parity with assertions/pimAssertions.js."""

from __future__ import annotations

from playwright.sync_api import expect


class PimAssertions:
    @staticmethod
    def assert_employee_list_loaded(pim_page: object) -> None:
        expect(pim_page.add_button).to_be_visible()

    @staticmethod
    def assert_add_employee_page_loaded(pim_page: object) -> None:
        expect(pim_page.first_name_input).to_be_visible()
        expect(pim_page.middle_name_input).to_be_visible()
        expect(pim_page.last_name_input).to_be_visible()
        expect(pim_page.employee_id_input).to_be_visible()
        expect(pim_page.save_button).to_be_visible()

    @staticmethod
    def assert_personal_details_loaded(pim_page: object) -> None:
        assert pim_page.is_personal_details_loaded()
