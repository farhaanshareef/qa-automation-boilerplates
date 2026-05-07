"""Page object for the iOS landing screen of UIKitCatalog.app."""

from __future__ import annotations

from src.utilities.appium.user_simulations import UserSimulations
from tests.ios.landing import landing_locators as L


class LandingScreen:
    """Base page object — every iOS feature page extends this."""

    def __init__(self, driver) -> None:
        self.driver = driver
        self.appium = UserSimulations(driver)

    # ---- assertions ---------------------------------------------------

    def assert_landing_screen_title(self) -> None:
        assert self.appium.is_displayed(L.LANDING_TITLE), (
            "Expected the UIKitCatalog landing nav bar to be visible."
        )

    # ---- navigation ---------------------------------------------------

    def navigate_to_alert_views_screen(self) -> None:
        self.appium.click(L.ALERT_VIEWS_CELL)
