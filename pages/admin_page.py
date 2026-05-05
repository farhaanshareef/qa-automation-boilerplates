"""Parity with pages/AdminPage.js."""

from __future__ import annotations

from playwright.sync_api import Locator, Page

from config.constants import (
    ADMIN_USER_EDIT_URL_PATTERN,
    ADMIN_USER_MANAGEMENT_URL_PATTERN,
    ROUTES,
)
from locators.admin_page_locators import ADMIN_PAGE_LOCATORS
from pages.base_page import BasePage


class AdminPage(BasePage):
    def __init__(self, page: Page) -> None:
        super().__init__(page)
        loc = ADMIN_PAGE_LOCATORS
        self.admin_menu_item = page.get_by_role("link", name=loc["admin_menu_item_name"])
        ulab = loc["username_label"]
        self.search_username_input = page.locator(
            f"xpath=(//form//label[normalize-space()='{ulab}']/ancestor::div[contains(@class,'oxd-input-group')]//input)[1]"
        )
        self.edit_username_input = page.locator(
            f"xpath=//form//label[normalize-space()='{ulab}']/ancestor::div[contains(@class,'oxd-input-group')]//input"
        )
        self.search_button = page.get_by_role("button", name=loc["search_button_name"])
        self.save_button = page.locator("//form//button[@type='submit' and normalize-space()='Save']")
        self.success_toast = page.get_by_text(loc["success_toast_text"])

    def result_row_by_username(self, username: str) -> Locator:
        return self.page.locator(
            f"xpath=//div[contains(@class,'oxd-table-body')]//div[contains(@class,'oxd-table-row')]"
            f"[.//div[normalize-space()='{username}']]"
        ).first

    def edit_button_for_username(self, username: str) -> Locator:
        return self.result_row_by_username(username).locator("button:has(i.bi-pencil-fill)")

    def open_admin_user_management(self) -> None:
        self.element_actions.click(self.admin_menu_item)
        self.wait_utils.wait_for_url(ADMIN_USER_MANAGEMENT_URL_PATTERN)
        self.wait_utils.wait_for_visible(self.search_username_input)

    def search_by_username(self, username: str) -> None:
        self.element_actions.fill(self.search_username_input, username)
        self.element_actions.click(self.search_button)
        self.wait_utils.wait_for_visible(self.result_row_by_username(username))

    def open_user_for_edit(self, username: str) -> None:
        result_row = self.result_row_by_username(username)
        self.wait_utils.wait_for_visible(result_row)
        self.element_actions.click(self.edit_button_for_username(username))
        self.wait_utils.wait_for_url(ADMIN_USER_EDIT_URL_PATTERN)
        self.wait_utils.wait_for_visible(self.edit_username_input)

    def update_username(self, username: str) -> None:
        self.element_actions.fill(self.edit_username_input, username)
        self.element_actions.click(self.save_button)

    def is_admin_user_management_loaded(self) -> bool:
        return ROUTES["admin_user_management_url_fragment"] in self.page.url

    def is_user_updated(self) -> bool:
        self.wait_utils.wait_for_visible(self.success_toast)
        return self.success_toast.is_visible()
