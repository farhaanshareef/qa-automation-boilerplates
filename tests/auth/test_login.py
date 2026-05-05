"""Parity with tests/auth/login.spec.js."""

from __future__ import annotations

import pytest
from playwright.sync_api import Page

from assertions.login_assertions import LoginAssertions
from pages.login_page import LoginPage


@pytest.mark.smoke
@pytest.mark.testrail(case_id=2711741)
def test_web_login_001_smoke_user_can_log_in_with_valid_credentials(
    page: Page,
    login_page: LoginPage,
    app_env,
) -> None:
    """WEB-LOGIN-001 @smoke user can log in with valid credentials."""
    login_page.navigate()
    LoginAssertions.assert_login_page_displayed(login_page)
    login_page.login_as(app_env.username, app_env.password)
    LoginAssertions.assert_dashboard_loaded(login_page, page)
