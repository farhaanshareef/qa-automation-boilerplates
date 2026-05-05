"""Parity with assertions/buzzAssertions.js."""

from __future__ import annotations

from playwright.sync_api import expect


class BuzzAssertions:
    @staticmethod
    def assert_buzz_loaded(buzz_page: object) -> None:
        assert buzz_page.is_buzz_loaded()
        expect(buzz_page.post_input).to_be_visible()
        expect(buzz_page.share_photos_button).to_be_visible()

    @staticmethod
    def assert_post_visible(buzz_page: object, post_text: str) -> None:
        assert buzz_page.is_post_visible(post_text)
        expect(buzz_page.post_text_in_feed(post_text)).to_be_visible()
