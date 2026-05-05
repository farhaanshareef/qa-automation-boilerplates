import os


def appium_url() -> str | None:
    u = os.environ.get("APPIUM_URL", "").strip()
    return u or None
