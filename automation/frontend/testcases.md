# OrangeHRM Automation Test Cases

## Test Case ID: WEB-LOGIN-001
Title: Verify login with valid credentials
Module: Authentication
Actor: Admin User
Label: Functional
Type: Functional Web
Automated: Yes
Priority: High

Steps:
1. Open the OrangeHRM login page.
2. Enter a valid username.
3. Enter a valid password.
4. Click the Login button.

Expected Result:
The user should be redirected to the OrangeHRM dashboard.

---

## Test Case ID: WEB-PASSWORD-001
Title: Verify user can change account password
Module: Profile
Actor: Admin User
Label: Functional
Type: Functional Web
Automated: Yes
Priority: Medium

Steps:
1. Login to OrangeHRM with valid credentials.
2. Open the profile dropdown from the top-right corner.
3. Click Change Password.
4. Enter the current password.
5. Enter and confirm the new password.
6. Click Save.

Expected Result:
The password should be updated successfully and a success message should be displayed.

---

## Test Case ID: WEB-ADMIN-001
Title: Verify admin can search and edit a system user username
Module: Admin
Actor: Admin User
Label: Functional
Type: Functional Web
Automated: Yes
Priority: Medium

Steps:
1. Login to OrangeHRM with valid credentials.
2. Navigate to the Admin module.
3. Search for a system user by username.
4. Open the matching user record for editing.
5. Update the username.
6. Click Save.

Expected Result:
The selected system user should be updated successfully.

---

## Test Case ID: WEB-PIM-001
Title: Verify user can add a new employee with profile photo
Module: PIM
Actor: Admin User
Label: Functional
Type: Functional Web
Automated: Yes
Priority: High

Steps:
1. Login to OrangeHRM with valid credentials.
2. Navigate to the PIM module.
3. Click Add.
4. Enter employee first name, middle name, last name, and employee ID.
5. Upload a profile photo.
6. Click Save.

Expected Result:
The employee should be created successfully and the personal details page should be displayed.

---

## Test Case ID: WEB-BUZZ-001
Title: Verify user can create a Buzz post with photo
Module: Buzz
Actor: Admin User
Label: Functional
Type: Functional Web
Automated: Yes
Priority: Medium

Steps:
1. Login to OrangeHRM with valid credentials.
2. Navigate to the Buzz module.
3. Enter a post message.
4. Click Share Photos.
5. Upload a photo.
6. Click Share and then Post.

Expected Result:
The Buzz post should be created successfully and visible in the newsfeed.
