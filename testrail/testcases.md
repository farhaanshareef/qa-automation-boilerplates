# TestRail source-of-truth — Mobile Automation Boilerplate (Python)

Each block below describes one TestRail case. They are separated by `---`.
Run `python scripts/testrail_import.py` after editing this file to sync to TestRail.

Recognised fields (case-insensitive):
- `Section`           — TestRail section name (created if missing)
- `TC-ID`             — local test case id (e.g. `TC-MOBILE-001`); also used in test docstrings
- `Title`             — TestRail case title
- `Preconditions`     — multi-line, free text
- `Steps`             — numbered or bulleted list, multi-line
- `Expected`          — multi-line, free text

---

## Section: Android - Echo Box
TC-ID: TC-MOBILE-001
Title: Echo Box screen opens from landing screen
Preconditions:
TheApp.apk is installed and on the landing screen.
Steps:
1. Tap the "Echo Box" tile.
Expected:
The Echo Box screen title is visible.

---

## Section: Android - Echo Box
TC-ID: TC-MOBILE-002
Title: Echo Box saves and echoes the entered message
Preconditions:
The Echo Box screen is open.
Steps:
1. Type a unique message into the "messageInput" field.
2. Tap "Save".
Expected:
The "savedMessage" element shows the same text that was typed.

---

## Section: Android - Echo Box
TC-ID: TC-MOBILE-003
Title: Navigate back from Echo Box to landing screen
Preconditions:
The Echo Box screen is open.
Steps:
1. Tap the back button in the action bar.
Expected:
The landing screen "TheApp" title is visible.

---

## Section: iOS - Alert Views
TC-ID: TC-MOBILE-101
Title: Alert Views screen opens from landing screen
Preconditions:
UIKitCatalog.app is installed on the iOS simulator and on the landing screen.
Steps:
1. Tap the "Alert Views" cell.
Expected:
The Alert Views nav-bar title is visible.

---

## Section: iOS - Alert Views
TC-ID: TC-MOBILE-102
Title: Simple alert opens, dismisses with OK
Preconditions:
The Alert Views screen is open.
Steps:
1. Tap the "Simple" cell.
2. Tap the "OK" button on the alert.
Expected:
The alert dismisses and the Alert Views nav bar is visible again.

---

## Section: iOS - Alert Views
TC-ID: TC-MOBILE-103
Title: Navigate back from Alert Views to landing screen
Preconditions:
The Alert Views screen is open.
Steps:
1. Tap the "UIKitCatalog" back button.
Expected:
The landing screen navigation bar titled "UIKitCatalog" is visible.
