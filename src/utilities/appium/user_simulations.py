"""User-simulation helpers — every element interaction in tests goes through this module.

Why? So we get consistent waits, structured logging, and meaningful timeout
errors no matter which test or page object triggered the action. Page objects
should never call ``driver.find_element(...)`` directly; use ``UserSimulations``.

Selectors follow Appium-Python-Client conventions: pass a tuple of
``(by, locator)`` from ``selenium.webdriver.common.by.By`` or
``appium.webdriver.common.appiumby.AppiumBy``. The Locators modules in
``tests/<platform>/<feature>/`` produce these tuples.
"""

from __future__ import annotations

import secrets
from typing import Any, Sequence

from selenium.common.exceptions import (
    NoSuchElementException,
    TimeoutException,
    WebDriverException,
)
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from src.utilities.logger import log

DEFAULT_WAIT_S: int = 15

# Type alias — a "locator" here is the (By, value) tuple Selenium / Appium accept.
Locator = tuple[str, str]


class UserSimulations:
    """All element interactions for the test suite.

    Constructed once per test via the ``appium`` fixture (see ``tests/conftest.py``)
    and re-used. Wraps the active Appium ``driver``; if you need to swap drivers
    mid-test, instantiate a new one.
    """

    def __init__(self, driver: Any, default_wait_s: int = DEFAULT_WAIT_S) -> None:
        self.driver = driver
        self.default_wait_s = default_wait_s

    # ------------------------------------------------------------------
    # internal locator helpers
    # ------------------------------------------------------------------

    def _wait(self, timeout: int | None = None) -> WebDriverWait:
        return WebDriverWait(self.driver, timeout or self.default_wait_s)

    def _locate_visible(self, locator: Locator, timeout: int | None = None) -> Any:
        log.info(f"{timeout or self.default_wait_s}s - Waiting for element using - {locator}")
        return self._wait(timeout).until(EC.visibility_of_element_located(locator))

    def _locate_clickable(self, locator: Locator, timeout: int | None = None) -> Any:
        # Note: Selenium's `element_to_be_clickable` checks visibility AND enabled
        # state — the exact equivalent of WDIO's `waitForDisplayed + waitForEnabled`
        # workaround for native sessions.
        log.info(f"{timeout or self.default_wait_s}s - Waiting for element using - {locator}")
        return self._wait(timeout).until(EC.element_to_be_clickable(locator))

    # ------------------------------------------------------------------
    # core actions
    # ------------------------------------------------------------------

    def click(self, locator: Locator) -> None:
        log.info(f"Trying to click element with locator - {locator}")
        self._locate_clickable(locator).click()

    def send_keys(self, locator: Locator, text: str) -> None:
        log.info(f"Trying to send keys  - {text}")
        log.info(f"To locator - {locator}")
        element = self._locate_clickable(locator)
        element.send_keys(text)

    def clear(self, locator: Locator) -> None:
        log.info(f"Trying to clear element contents from element with locator - {locator}")
        self._locate_clickable(locator).clear()

    def get_text(self, locator: Locator) -> str:
        log.info(f"Trying to get text from element with locator - {locator}")
        return self._locate_visible(locator).text

    def get_attribute(self, locator: Locator, attribute: str) -> str | None:
        log.info(f"Trying to read attribute \"{attribute}\" from element with locator - {locator}")
        return self._locate_visible(locator).get_attribute(attribute)

    def is_displayed(self, locator: Locator, timeout: int | None = None) -> bool:
        log.info(f"Trying to check if element is displayed with locator - {locator}")
        try:
            self._locate_visible(locator, timeout)
            log.info("Element found")
            return True
        except (TimeoutException, NoSuchElementException):
            log.warning(f"Element NOT displayed within {timeout or self.default_wait_s}s: {locator}")
            return False

    def is_enabled(self, locator: Locator) -> bool:
        return self._locate_visible(locator).is_enabled()

    # ------------------------------------------------------------------
    # waits
    # ------------------------------------------------------------------

    def wait_until_visible(self, locator: Locator, timeout: int | None = None) -> Any:
        return self._locate_visible(locator, timeout)

    def wait_until_clickable(self, locator: Locator, timeout: int | None = None) -> Any:
        return self._locate_clickable(locator, timeout)

    def wait_until_gone(self, locator: Locator, timeout: int | None = None) -> None:
        log.info(
            f"{timeout or self.default_wait_s}s - Waiting for element to disappear - {locator}"
        )
        self._wait(timeout).until(EC.invisibility_of_element_located(locator))

    # ------------------------------------------------------------------
    # gestures
    # ------------------------------------------------------------------

    def swipe(self, direction: str = "up", percent: float = 0.6) -> None:
        size = self.driver.get_window_size()
        width, height = size["width"], size["height"]
        start_x = width // 2
        start_y = int(height * 0.7)
        end_y = int(height * (0.7 - percent))

        deltas = {
            "up": (start_x, start_y, start_x, end_y),
            "down": (start_x, end_y, start_x, start_y),
            "left": (int(width * 0.8), start_y, int(width * 0.2), start_y),
            "right": (int(width * 0.2), start_y, int(width * 0.8), start_y),
        }
        if direction not in deltas:
            raise ValueError(f"Unknown swipe direction: {direction}")

        x1, y1, x2, y2 = deltas[direction]
        log.info(f"Swiping {direction} by {round(percent * 100)}%")
        # Appium 2 W3C action: use the unified `mobile: swipeGesture` if available,
        # else fall back to driver.swipe (deprecated but still works on most drivers).
        try:
            self.driver.execute_script(
                "mobile: swipeGesture",
                {"left": x1, "top": y1, "width": abs(x2 - x1) or 1, "height": abs(y2 - y1) or 1, "direction": direction, "percent": percent},
            )
        except WebDriverException:
            self.driver.swipe(x1, y1, x2, y2, 600)

    def hide_keyboard(self) -> None:
        try:
            if self.driver.is_keyboard_shown():
                self.driver.hide_keyboard()
        except WebDriverException:
            # Not every driver/version supports hide_keyboard — best-effort.
            pass

    # ------------------------------------------------------------------
    # app lifecycle
    # ------------------------------------------------------------------

    def terminate_app(self, app_id: str) -> None:
        if not app_id:
            return
        try:
            self.driver.terminate_app(app_id)
        except WebDriverException:
            # Idempotent: already terminated is fine.
            pass

    def activate_app(self, app_id: str) -> None:
        if not app_id:
            return
        self.driver.activate_app(app_id)

    def reset_app(self, app_id: str) -> None:
        self.terminate_app(app_id)
        self.activate_app(app_id)

    # ------------------------------------------------------------------
    # misc
    # ------------------------------------------------------------------

    @staticmethod
    def generate_unique_string(length: int = 32) -> str:
        return secrets.token_hex(length // 2)[:length]

    @staticmethod
    def chain(*locators: Locator) -> Sequence[Locator]:
        # Minor convenience for assembling locator chains. Kept here so tests
        # never compose locator strings inline.
        return tuple(locators)
