"""Parity with tests/pim/add-employee.spec.js."""

from __future__ import annotations

import pytest
from playwright.sync_api import Page

from assertions.login_assertions import LoginAssertions
from assertions.pim_assertions import PimAssertions
from pages.login_page import LoginPage
from pages.pim_page import PimPage


@pytest.mark.testrail(case_id=2711744)
def test_web_pim_001_user_can_add_a_new_employee_with_profile_photo(
    page: Page,
    login_page: LoginPage,
    pim_page: PimPage,
    app_env,
) -> None:
    """WEB-PIM-001 user can add a new employee with profile photo."""
    login_page.navigate()
    login_page.login_as(app_env.username, app_env.password)
    LoginAssertions.assert_dashboard_loaded(login_page, page)

    pim_page.open_employee_list()
    PimAssertions.assert_employee_list_loaded(pim_page)

    pim_page.open_add_employee()
    PimAssertions.assert_add_employee_page_loaded(pim_page)

    pim_page.add_employee(
        {
            "first_name": app_env.pim_employee_first_name,
            "middle_name": app_env.pim_employee_middle_name,
            "last_name": app_env.pim_employee_last_name,
            "employee_id": app_env.pim_employee_id,
            "photo_path": app_env.pim_employee_photo_path,
        }
    )
    PimAssertions.assert_personal_details_loaded(pim_page)
