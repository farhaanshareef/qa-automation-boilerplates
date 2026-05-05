"""Parity with tests/buzz/create-photo-post.spec.js."""

from __future__ import annotations

import pytest
from playwright.sync_api import Page

from assertions.buzz_assertions import BuzzAssertions
from assertions.login_assertions import LoginAssertions
from pages.buzz_page import BuzzPage
from pages.login_page import LoginPage


@pytest.mark.testrail(case_id=2711745)
def test_web_buzz_001_user_can_create_a_new_buzz_post_with_photo(
    page: Page,
    login_page: LoginPage,
    buzz_page: BuzzPage,
    app_env,
) -> None:
    """WEB-BUZZ-001 user can create a new buzz post with photo."""
    login_page.navigate()
    login_page.login_as(app_env.username, app_env.password)
    LoginAssertions.assert_dashboard_loaded(login_page, page)

    buzz_page.open_buzz()
    BuzzAssertions.assert_buzz_loaded(buzz_page)

    buzz_page.create_photo_post(app_env.buzz_post_text, app_env.buzz_photo_path)
    BuzzAssertions.assert_post_visible(buzz_page, app_env.buzz_post_text)
