"""Gesture helpers — scroll/swipe wrappers for Appium."""

from __future__ import annotations

from appium.webdriver.webdriver import WebDriver


def swipe_up(driver: WebDriver, duration_ms: int = 400) -> None:
    size = driver.get_window_size()
    w, h = size["width"], size["height"]
    driver.swipe(w // 2, int(h * 0.8), w // 2, int(h * 0.2), duration_ms)
