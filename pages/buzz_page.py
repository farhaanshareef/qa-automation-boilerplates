"""Parity with pages/BuzzPage.js."""

from __future__ import annotations

from playwright.sync_api import Locator, Page, TimeoutError as PlaywrightTimeoutError

from config.constants import BUZZ_URL_PATTERN, ROUTES
from locators.buzz_page_locators import BUZZ_PAGE_LOCATORS
from pages.base_page import BasePage


class BuzzPage(BasePage):
    def __init__(self, page: Page) -> None:
        super().__init__(page)
        loc = BUZZ_PAGE_LOCATORS
        self.buzz_menu_item = page.get_by_role("link", name=loc["buzz_menu_item_name"])
        self.post_input = page.get_by_placeholder(loc["post_input_placeholder"]).first
        self.share_photos_button = page.get_by_role("button", name=loc["share_photos_button_name"])
        self.photo_dialog = page.get_by_role("dialog")
        self.post_button = page.get_by_role("button", name=loc["post_button_name"]).first
        self.photo_upload_input = page.locator("input[type='file']")

    def post_text_in_feed(self, post_text: str) -> Locator:
        return self.page.get_by_text(post_text, exact=True).first

    def open_buzz(self) -> None:
        self.element_actions.click(self.buzz_menu_item)
        self.wait_utils.wait_for_url(BUZZ_URL_PATTERN)
        self.wait_utils.wait_for_visible(self.post_input)

    def create_photo_post(self, post_text: str, photo_path: str | None) -> None:
        self.element_actions.fill(self.post_input, post_text)
        self.element_actions.click(self.share_photos_button)
        if photo_path:
            self.photo_upload_input.set_input_files(photo_path)
        self.click_modal_share_button()
        self.photo_dialog.wait_for(state="hidden")
        self.wait_utils.wait_for_visible(self.post_input)
        self.element_actions.fill(self.post_input, post_text)
        self.click_when_available(self.post_button)
        self.post_text_in_feed(post_text).wait_for(state="visible", timeout=30_000)

    def click_when_available(self, locator: Locator) -> None:
        locator.wait_for(state="visible")
        locator.wait_for(state="attached")
        locator.click()

    def click_modal_share_button(self) -> None:
        deadline_ms = 30_000
        import time as _time

        start = _time.monotonic()
        last_error: BaseException | None = None
        loc = BUZZ_PAGE_LOCATORS
        while (_time.monotonic() - start) * 1000 < deadline_ms:
            try:
                share_button = self.photo_dialog.get_by_role("button", name=loc["share_button_name"])
                share_button.wait_for(state="visible", timeout=5_000)
                share_button.click(timeout=5_000)
                return
            except PlaywrightTimeoutError as exc:
                last_error = exc
                self.page.wait_for_timeout(500)
        if last_error:
            raise last_error
        raise RuntimeError("Share button not found in photo dialog")

    def is_buzz_loaded(self) -> bool:
        return ROUTES["buzz_url_fragment"] in self.page.url

    def is_post_visible(self, post_text: str) -> bool:
        post = self.post_text_in_feed(post_text)
        self.wait_utils.wait_for_visible(post)
        return post.is_visible()
