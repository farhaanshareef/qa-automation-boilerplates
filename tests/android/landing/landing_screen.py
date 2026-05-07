"""Page object for the Android landing screen.

Inheritable: feature pages that are *reachable from* the landing screen extend
this class so a test can call ``assert_landing_screen_title()`` after navigating
back without composing two page objects.
"""

from __future__ import annotations

from src.utilities.appium.user_simulations import UserSimulations
from tests.android.landing import landing_locators as L


class LandingScreen:
    """Base page object — every Android feature page extends this."""

    def __init__(self, driver) -> None:
        self.driver = driver
        self.appium = UserSimulations(driver)

    # ---- assertions ---------------------------------------------------

    def assert_landing_screen_title(self) -> None:
        assert self.appium.is_displayed(L.LANDING_TITLE), (
            "Expected the landing screen to be visible (TheApp title) but it was not."
        )

    # ---- navigation ---------------------------------------------------

    def navigate_to_echo_box_screen(self) -> None:
        self.appium.click(L.ECHO_BOX_TILE)

    def navigate_to_login_screen(self) -> None:
        self.appium.click(L.LOGIN_SCREEN_TILE)
