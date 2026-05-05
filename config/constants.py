"""Route fragments and timeouts — parity with config/constants.js."""

from __future__ import annotations

import re

# Path-only fragments (no host); base URL comes from .env via Playwright base_url.
ROUTES = {
    "login_path": "/web/index.php/auth/login",
    "change_password_path": "/web/index.php/pim/updatePassword",
    "admin_user_management_path": "/web/index.php/admin/viewSystemUsers",
    "pim_module_path": "/web/index.php/pim/viewPimModule",
    "pim_add_employee_path": "/web/index.php/pim/addEmployee",
    "buzz_path": "/web/index.php/buzz/viewBuzz",
    "dashboard_url_fragment": "/dashboard/index",
    "change_password_url_fragment": "/pim/updatePassword",
    "admin_user_management_url_fragment": "/admin/viewSystemUsers",
    "pim_personal_details_url_fragment": "/pim/viewPersonalDetails",
    "buzz_url_fragment": "/buzz/viewBuzz",
}

DASHBOARD_URL_PATTERN = re.compile(r".*/dashboard/index")
CHANGE_PASSWORD_URL_PATTERN = re.compile(r".*/pim/updatePassword")
ADMIN_USER_MANAGEMENT_URL_PATTERN = re.compile(r".*/admin/viewSystemUsers")
ADMIN_USER_EDIT_URL_PATTERN = re.compile(r".*/admin/saveSystemUser/\d+")
PIM_EMPLOYEE_LIST_URL_PATTERN = re.compile(r".*/pim/viewEmployeeList")
PIM_ADD_EMPLOYEE_URL_PATTERN = re.compile(r".*/pim/addEmployee")
PIM_PERSONAL_DETAILS_URL_PATTERN = re.compile(r".*/pim/viewPersonalDetails/empNumber/\d+")
BUZZ_URL_PATTERN = re.compile(r".*/buzz/viewBuzz")

DEFAULT_TIMEOUT_MS = 10_000
DEFAULT_NAVIGATION_TIMEOUT_MS = 15_000
