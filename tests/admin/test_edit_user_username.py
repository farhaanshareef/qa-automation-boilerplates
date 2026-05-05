"""Parity with tests/admin/edit-user-username.spec.js."""

from __future__ import annotations

import pytest
from playwright.sync_api import Page

from assertions.admin_assertions import AdminAssertions
from assertions.login_assertions import LoginAssertions
from pages.admin_page import AdminPage
from pages.login_page import LoginPage


@pytest.mark.testrail(case_id=2711743)
def test_web_admin_001_user_can_search_by_username_and_update_the_selected_admin_record(
    page: Page,
    login_page: LoginPage,
    admin_page: AdminPage,
    app_env,
) -> None:
    """WEB-ADMIN-001 user can search by username and update the selected admin record."""
    login_page.navigate()
    login_page.login_as(app_env.username, app_env.password)
    LoginAssertions.assert_dashboard_loaded(login_page, page)

    admin_page.open_admin_user_management()
    AdminAssertions.assert_user_management_loaded(admin_page)

    admin_page.search_by_username(app_env.admin_search_username)
    AdminAssertions.assert_search_result_visible(admin_page, app_env.admin_search_username)

    admin_page.open_user_for_edit(app_env.admin_search_username)
    AdminAssertions.assert_edit_user_form_loaded(admin_page)

    admin_page.update_username(app_env.admin_updated_username)
    AdminAssertions.assert_user_updated(admin_page)
