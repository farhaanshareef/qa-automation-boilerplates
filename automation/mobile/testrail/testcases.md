# Mobile Automation TestRail Cases

> Single source of truth for the TestRail importer. Add a new case here, run
> `npm run testrail:import`, and the TC-id you wrote (e.g. `TC-MOBILE-004`)
> becomes the key the WDIO reporter uses to publish results.

## TC-MOBILE-001 Echo Box screen opens from landing screen
- **Section:** Android - Echo Box
- **Priority:** 2
- **Type:** 1
- **References:**

**Preconditions:**
TheApp.apk is installed on the emulator and the launcher activity is on the landing screen.

**Steps:**
1. Tap the "Echo Box" tile on the landing screen.
2. Wait for the Echo Box screen to render.

**Expected Result:**
The header text "Echo Screen" is visible.

## TC-MOBILE-002 Echo Box saves and echoes the entered message
- **Section:** Android - Echo Box
- **Priority:** 2
- **Type:** 1
- **References:**

**Preconditions:**
On the Echo Box screen.

**Steps:**
1. Navigate to Echo Box screen.
2. Tap the message input field, clear it, type a unique 32-char string.
3. Tap the Save button.
4. Read the saved message label.

**Expected Result:**
The saved message label echoes back exactly the unique string.

## TC-MOBILE-003 Navigate back from Echo Box to landing screen
- **Section:** Android - Echo Box
- **Priority:** 2
- **Type:** 1
- **References:**

**Preconditions:**
On the Echo Box screen.

**Steps:**
1. Navigate to Echo Box screen.
2. Tap the "Navigate Up" button in the action bar.

**Expected Result:**
The landing screen title "TheApp" is visible.

## TC-MOBILE-101 Alert Views screen opens from landing screen
- **Section:** iOS - Alert Views
- **Priority:** 2
- **Type:** 1
- **References:**

**Preconditions:**
UIKitCatalog.app is installed on the iOS simulator and on the landing screen.

**Steps:**
1. Tap the "Alert Views" cell on the landing screen.
2. Wait for the Alert Views screen to render.

**Expected Result:**
The navigation bar titled "Alert Views" is visible.

## TC-MOBILE-102 Simple alert opens, dismisses with OK
- **Section:** iOS - Alert Views
- **Priority:** 2
- **Type:** 1
- **References:**

**Preconditions:**
On the Alert Views screen.

**Steps:**
1. Navigate to Alert Views.
2. Tap the "Simple" alert style.
3. Verify the simple alert (title + message + OK button) is visible.
4. Tap the OK button.

**Expected Result:**
The simple alert dialog disappears.

## TC-MOBILE-103 Navigate back from Alert Views to landing screen
- **Section:** iOS - Alert Views
- **Priority:** 2
- **Type:** 1
- **References:**

**Preconditions:**
On the Alert Views screen.

**Steps:**
1. Navigate to Alert Views.
2. Tap the "UIKitCatalog" back button.

**Expected Result:**
The landing screen navigation bar titled "UIKitCatalog" is visible.
