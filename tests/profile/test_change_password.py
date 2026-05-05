"""Parity with tests/profile/change-password.spec.js."""

from __future__ import annotations

import pytest
from playwright.sync_api import Page

from assertions.change_password_assertions import ChangePasswordAssertions
from assertions.login_assertions import LoginAssertions
from pages.change_password_page import ChangePasswordPage
from pages.login_page import LoginPage


@pytest.mark.testrail(case_id=2711742)
def test_web_password_001_user_can_open_the_profile_menu_and_change_the_account_password(
    page: Page,
    login_page: LoginPage,
    change_password_page: ChangePasswordPage,
    app_env,
) -> None:
    """WEB-PASSWORD-001 user can open the profile menu and change the account password."""
    login_page.navigate()
    login_page.login_as(app_env.username, app_env.password)
    LoginAssertions.assert_dashboard_loaded(login_page, page)

    change_password_page.open_from_user_menu()
    ChangePasswordAssertions.assert_change_password_page_loaded(change_password_page)

    change_password_page.change_password(app_env.password, app_env.new_password)
    ChangePasswordAssertions.assert_password_updated(change_password_page)
