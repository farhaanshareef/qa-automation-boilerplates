"""Parity with pages/ChangePasswordPage.js."""

from __future__ import annotations

from playwright.sync_api import Locator, Page

from config.constants import CHANGE_PASSWORD_URL_PATTERN, ROUTES
from locators.change_password_page_locators import CHANGE_PASSWORD_PAGE_LOCATORS
from pages.base_page import BasePage


class ChangePasswordPage(BasePage):
    def __init__(self, page: Page) -> None:
        super().__init__(page)
        loc = CHANGE_PASSWORD_PAGE_LOCATORS
        self.user_dropdown_tab = page.locator(loc["user_dropdown_tab"])
        self.change_password_menu_item = page.get_by_role(
            "menuitem", name=loc["change_password_menu_item_name"]
        )
        cpl = loc["current_password_label"]
        npl = loc["new_password_label"]
        cfp = loc["confirm_password_label"]
        self.current_password_input = page.locator(
            f"xpath=//label[normalize-space()='{cpl}']/ancestor::div[contains(@class,'oxd-input-group')]//input"
        )
        self.new_password_input = page.locator(
            f"xpath=(//label[normalize-space()='{npl}']/ancestor::div[contains(@class,'oxd-input-group')]//input)[1]"
        )
        self.confirm_password_input = page.locator(
            f"xpath=//label[normalize-space()='{cfp}']/ancestor::div[contains(@class,'oxd-input-group')]//input"
        )
        self.save_button = page.get_by_role("button", name=loc["save_button_name"])
        self.success_toast = page.get_by_text(loc["success_toast_text"])

    def open_from_user_menu(self) -> None:
        self.element_actions.click(self.user_dropdown_tab)
        self.element_actions.click(self.change_password_menu_item)
        self.wait_utils.wait_for_url(CHANGE_PASSWORD_URL_PATTERN)
        self.wait_utils.wait_for_visible(self.current_password_input)

    def change_password(self, current_password: str, new_password: str) -> None:
        self.element_actions.fill(self.current_password_input, current_password)
        self.element_actions.fill(self.new_password_input, new_password)
        self.element_actions.fill(self.confirm_password_input, new_password)
        self.element_actions.click(self.save_button)

    def is_change_password_page_loaded(self) -> bool:
        return ROUTES["change_password_url_fragment"] in self.page.url

    def is_password_updated(self) -> bool:
        self.wait_utils.wait_for_visible(self.success_toast)
        return self.success_toast.is_visible()
