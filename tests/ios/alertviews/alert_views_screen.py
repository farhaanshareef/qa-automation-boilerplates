"""Page object for the iOS Alert Views screen.

Extends ``LandingScreen`` so a test can navigate forward, exercise the alert,
and then navigate back via ``assert_landing_screen_title()``.
"""

from __future__ import annotations

from tests.ios.alertviews import alert_views_locators as L
from tests.ios.landing.landing_screen import LandingScreen


class AlertViewsScreen(LandingScreen):
    """Alert Views page object."""

    # ---- assertions ---------------------------------------------------

    def assert_alert_views_screen_title(self) -> None:
        assert self.appium.is_displayed(L.ALERT_VIEWS_TITLE), (
            "Expected the Alert Views nav bar to be visible after navigating from landing."
        )

    # ---- actions ------------------------------------------------------

    def open_simple_alert(self) -> None:
        self.appium.click(L.SIMPLE_ALERT_CELL)

    def dismiss_alert_with_ok(self) -> None:
        self.appium.click(L.OK_BUTTON)

    def navigate_back_to_landing(self) -> None:
        self.appium.click(L.BACK_BUTTON)
