"""Screen object — maps to catalog listing (mobile-automation.rules: POM)."""

from __future__ import annotations

from appium.webdriver import WebElement
from appium.webdriver.webdriver import WebDriver


class CatalogScreen:
    def __init__(self, driver: WebDriver) -> None:
        self.driver = driver

    def product_list(self) -> WebElement:
        return self.driver.find_element("accessibility id", "product-list")
