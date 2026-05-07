"""Page object for the Android Echo Box screen.

Extends ``LandingScreen`` so a test can navigate forward, exercise Echo Box,
then navigate back and call ``assert_landing_screen_title()`` without juggling
two page objects.
"""

from __future__ import annotations

from tests.android.echobox import echo_box_locators as L
from tests.android.landing.landing_screen import LandingScreen


class EchoBoxScreen(LandingScreen):
    """Echo Box page object."""

    # ---- assertions ---------------------------------------------------

    def assert_echo_box_screen_title(self) -> None:
        assert self.appium.is_displayed(L.ECHO_BOX_TITLE), (
            "Expected the Echo Box title to be visible after navigating from landing."
        )

    def assert_saved_data(self, expected: str) -> None:
        actual = self.appium.get_text(L.SAVED_MESSAGE)
        assert actual == expected, (
            f"Saved message mismatch — expected '{expected}', got '{actual}'."
        )

    # ---- actions ------------------------------------------------------

    def send_data_to_message_input_text_box(self, text: str) -> None:
        self.appium.send_keys(L.MESSAGE_INPUT, text)

    def save_data_sent_to_message_text_box(self) -> None:
        self.appium.click(L.SAVE_BUTTON)

    def navigate_from_echo_box_screen_to_landing_screen(self) -> None:
        self.appium.click(L.BACK_BUTTON)
