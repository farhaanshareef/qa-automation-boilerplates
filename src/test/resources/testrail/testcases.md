# Mobile Automation — TestRail Import Source

> Importer source for `gradle testRailImport`. Same flat schema as
> `automation/api-js/testcases.md` in BE-Automation:
>
> ```
> ## Test Case ID: TC-MOBILE-NNN
> Title: ...
> Module: ...
> Actor: ...
> Label: ...
> Type: ...
> Priority: ...
>
> Steps:
> 1. ...
>
> Expected Result:
> ...
>
> ---
> ```
>
> After adding/removing cases here, run `gradle testRailImport` then
> `gradle testRailCreateRun`.

## Test Case ID: TC-MOBILE-001
Title: Echo Box screen opens from landing screen
Module: EchoBox (Android)
Actor: End user
Label: Functional
Type: Functional
Priority: High

Steps:
1. Launch TheApp.apk on the Android emulator.
2. Tap the "Echo Box" link on the landing screen.

Expected Result:
The Echo Box screen renders with the title "Echo Screen".

---

## Test Case ID: TC-MOBILE-002
Title: Echo Box saves and echoes the entered message
Module: EchoBox (Android)
Actor: End user
Label: Functional
Type: Functional
Priority: High

Steps:
1. Launch TheApp.apk and open the Echo Box screen.
2. Type a unique string into the message input field.
3. Tap the Save button.

Expected Result:
The saved message displayed on screen equals the string just entered.

---

## Test Case ID: TC-MOBILE-003
Title: Navigate back from Echo Box to landing screen
Module: EchoBox (Android)
Actor: End user
Label: Functional
Type: Functional
Priority: Medium

Steps:
1. Launch TheApp.apk and open the Echo Box screen.
2. Tap the "Navigate Up" button.

Expected Result:
The landing screen with the title "TheApp" is displayed.

---
