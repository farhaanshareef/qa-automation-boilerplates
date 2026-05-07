"""Android Echo Box tests.

Each test docstring's first line MUST start with the TC-id (``TC-MOBILE-NNN``).
The TestRail reporter uses that to look up the case id in ``case_mapping.json``
— without it the result is ignored.
"""

from __future__ import annotations

import pytest

from tests.android.echobox.echo_box_screen import EchoBoxScreen


@pytest.fixture()
def echo_box_screen(driver) -> EchoBoxScreen:
    return EchoBoxScreen(driver)


@pytest.mark.android
class TestEchoBoxAndroid:
    def test_tc_mobile_001_echo_box_screen_opens_from_landing(self, echo_box_screen):
        """TC-MOBILE-001 Echo Box screen opens from landing screen"""
        echo_box_screen.navigate_to_echo_box_screen()
        echo_box_screen.assert_echo_box_screen_title()

    def test_tc_mobile_002_echo_box_saves_and_echoes_message(
        self, echo_box_screen, unique_string
    ):
        """TC-MOBILE-002 Echo Box saves and echoes the entered message"""
        echo_box_screen.navigate_to_echo_box_screen()
        echo_box_screen.send_data_to_message_input_text_box(unique_string)
        echo_box_screen.save_data_sent_to_message_text_box()
        echo_box_screen.assert_saved_data(unique_string)

    def test_tc_mobile_003_navigate_back_from_echo_box(self, echo_box_screen):
        """TC-MOBILE-003 Navigate back from Echo Box to landing screen"""
        echo_box_screen.navigate_to_echo_box_screen()
        echo_box_screen.navigate_from_echo_box_screen_to_landing_screen()
        echo_box_screen.assert_landing_screen_title()
