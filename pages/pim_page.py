"""Parity with pages/PimPage.js."""

from __future__ import annotations

import time
from typing import Any

from playwright.sync_api import Locator, Page, TimeoutError as PlaywrightTimeoutError

from config.constants import (
    PIM_ADD_EMPLOYEE_URL_PATTERN,
    PIM_EMPLOYEE_LIST_URL_PATTERN,
    PIM_PERSONAL_DETAILS_URL_PATTERN,
    ROUTES,
)
from locators.pim_page_locators import PIM_PAGE_LOCATORS
from pages.base_page import BasePage


class PimPage(BasePage):
    def __init__(self, page: Page) -> None:
        super().__init__(page)
        loc = PIM_PAGE_LOCATORS
        self.pim_menu_item = page.get_by_role("link", name=loc["pim_menu_item_name"])
        self.add_button = page.get_by_role("button", name=loc["add_button_name"]).first
        self.first_name_input = page.get_by_placeholder(loc["first_name_placeholder"])
        self.middle_name_input = page.get_by_placeholder(loc["middle_name_placeholder"])
        self.last_name_input = page.get_by_placeholder(loc["last_name_placeholder"])
        elab = loc["employee_id_label"]
        self.employee_id_input = page.locator(
            f"xpath=//label[normalize-space()='{elab}']/ancestor::div[contains(@class,'oxd-input-group')]//input"
        )
        self.photo_upload_input = page.locator("input[type='file']")
        self.save_button = page.locator("//form//button[@type='submit' and normalize-space()='Save']")
        self.duplicate_employee_id_message = page.get_by_text("Employee Id already exists")

    @staticmethod
    def generate_employee_id() -> str:
        return str(int(time.time() * 1000))[-6:]

    def open_employee_list(self) -> None:
        self.element_actions.click(self.pim_menu_item)
        self.wait_utils.wait_for_url(PIM_EMPLOYEE_LIST_URL_PATTERN)
        self.wait_utils.wait_for_visible(self.add_button)

    def open_add_employee(self) -> None:
        self.element_actions.click(self.add_button)
        self.wait_utils.wait_for_url(PIM_ADD_EMPLOYEE_URL_PATTERN)
        self.wait_utils.wait_for_visible(self.first_name_input)

    def upload_employee_photo(self, photo_path: str) -> None:
        self.photo_upload_input.set_input_files(photo_path)

    def add_employee(self, payload: dict[str, Any]) -> None:
        first = str(payload["first_name"])
        middle = str(payload["middle_name"])
        last = str(payload["last_name"])
        photo_path = payload.get("photo_path")
        employee_id = payload.get("employee_id")

        self.element_actions.fill(self.first_name_input, first)
        self.element_actions.fill(self.middle_name_input, middle)
        self.element_actions.fill(self.last_name_input, last)
        if photo_path:
            self.upload_employee_photo(str(photo_path))
        self.save_employee_with_unique_id(str(employee_id or self.generate_employee_id()))

    def save_employee_with_unique_id(self, employee_id: str) -> None:
        next_id = employee_id
        for _ in range(3):
            self.element_actions.fill(self.employee_id_input, next_id)
            self.element_actions.click(self.save_button)
            try:
                self.page.wait_for_url(PIM_PERSONAL_DETAILS_URL_PATTERN, timeout=8_000)
                return
            except PlaywrightTimeoutError:
                if self.duplicate_employee_id_message.is_visible(timeout=2_000):
                    next_id = self.generate_employee_id()
                    continue
                raise
        raise RuntimeError("Could not save employee after duplicate-id retries")

    def is_personal_details_loaded(self) -> bool:
        self.wait_utils.wait_for_url(PIM_PERSONAL_DETAILS_URL_PATTERN)
        return ROUTES["pim_personal_details_url_fragment"] in self.page.url
