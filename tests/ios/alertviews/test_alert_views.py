"""iOS Alert Views tests.

Each test docstring's first line MUST start with the TC-id (``TC-MOBILE-NNN``).
The TestRail reporter uses that to look up the case id in ``case_mapping.json``
— without it the result is ignored.
"""

from __future__ import annotations

import pytest

from tests.ios.alertviews.alert_views_screen import AlertViewsScreen


@pytest.fixture()
def alert_views_screen(driver) -> AlertViewsScreen:
    return AlertViewsScreen(driver)


@pytest.mark.ios
class TestAlertViewsIOS:
    def test_tc_mobile_101_alert_views_screen_opens_from_landing(self, alert_views_screen):
        """TC-MOBILE-101 Alert Views screen opens from landing screen"""
        alert_views_screen.navigate_to_alert_views_screen()
        alert_views_screen.assert_alert_views_screen_title()

    def test_tc_mobile_102_simple_alert_opens_dismisses_with_ok(self, alert_views_screen):
        """TC-MOBILE-102 Simple alert opens, dismisses with OK"""
        alert_views_screen.navigate_to_alert_views_screen()
        alert_views_screen.open_simple_alert()
        alert_views_screen.dismiss_alert_with_ok()
        alert_views_screen.assert_alert_views_screen_title()

    def test_tc_mobile_103_navigate_back_from_alert_views(self, alert_views_screen):
        """TC-MOBILE-103 Navigate back from Alert Views to landing screen"""
        alert_views_screen.navigate_to_alert_views_screen()
        alert_views_screen.navigate_back_to_landing()
        alert_views_screen.assert_landing_screen_title()
