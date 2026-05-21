# Reqres.in API Automation — TestRail Import Source

> Importer source for `npm run testrail:import`. Mirrors `testcases/TC-REQRES_API.md`
> (the canonical manual TC document) in the flat schema the importer expects:
>
> ```
> ## Test Case ID: TC-REQRES-NNN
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
> Keep this file in sync with `testcases/TC-REQRES_API.md` whenever cases are added,
> renamed, or removed (TestRail mapping in `testrail/mappingStore/caseMapping.json`
> is keyed on the `Test Case ID`).
>
> After removing cases from this file, run `npm run testrail:prune` to delete orphaned
> cases in TestRail and trim `caseMapping.json`, then `npm run testrail:import`.

## Test Case ID: TC-REQRES-001
Title: GET /api/users?page=2 returns paginated user list
Module: Users
Actor: API consumer
Label: Functional
Type: Functional
Priority: High

Steps:
1. Send GET /api/users?page=2 with header x-api-key from .env.

Expected Result:
HTTP 200. Body contains page == 2, per_page == 6, total, total_pages, data (array of user objects with id/email/first_name/last_name/avatar) and support.url. Response time < 3 s. Content-Type starts with application/json.

---

## Test Case ID: TC-REQRES-005
Title: GET /api/users/2 returns user with canonical schema
Module: Users
Actor: API consumer
Label: Functional
Type: Functional
Priority: High

Steps:
1. Send GET /api/users/2 with x-api-key from .env.

Expected Result:
HTTP 200. data.id == 2, data.email == janet.weaver@reqres.in, first_name == Janet, last_name == Weaver, avatar non-empty URL. support.url present. Response time < 3 s. Content-Type application/json.

---

## Test Case ID: TC-REQRES-008
Title: GET /api/users/23 returns 404 for unknown user
Module: Users
Actor: API consumer
Label: Functional
Type: Functional
Priority: High

Steps:
1. Send GET /api/users/23 with x-api-key from .env.

Expected Result:
HTTP 404. Body is {} (empty JSON). Response time < 3 s. Content-Type application/json.

---

## Test Case ID: TC-REQRES-009
Title: POST /api/users creates user and echoes payload
Module: Users
Actor: API consumer
Label: Functional
Type: Functional
Priority: High

Steps:
1. Send POST /api/users with body {"name":"morpheus","job":"leader"}.

Expected Result:
HTTP 201. Body echoes name=morpheus and job=leader, with server-generated id (string) and createdAt (ISO-8601). Response time < 3 s. Content-Type application/json.

---

## Test Case ID: TC-REQRES-011
Title: PUT /api/users/2 replaces user
Module: Users
Actor: API consumer
Label: Functional
Type: Functional
Priority: High

Steps:
1. Send PUT /api/users/2 with body {"name":"morpheus","job":"zion resident"}.

Expected Result:
HTTP 200. Body echoes name=morpheus and job=zion resident, with updatedAt (ISO-8601). Response time < 3 s.

---

## Test Case ID: TC-REQRES-015
Title: DELETE /api/users/2 returns 204
Module: Users
Actor: API consumer
Label: Functional
Type: Functional
Priority: High

Steps:
1. Send DELETE /api/users/2 with x-api-key from .env.

Expected Result:
HTTP 204. Body is empty. Response time < 3 s.

---

## Test Case ID: TC-REQRES-020
Title: POST /api/register with valid credentials succeeds
Module: Auth
Actor: API consumer
Label: Functional
Type: Functional
Priority: High

Steps:
1. Send POST /api/register with body {"email":"eve.holt@reqres.in","password":"pistol"}.

Expected Result:
HTTP 200. Body has id (int, == 4) and token (non-empty string). Response time < 3 s. Content-Type application/json.

---

## Test Case ID: TC-REQRES-021
Title: PATCH /api/users/2 partially updates user
Module: Users
Actor: API consumer
Label: Functional
Type: Functional
Priority: Medium

Steps:
1. Send PATCH /api/users/2 with body {"job":"zion resident"} and header x-api-key from .env.

Expected Result:
HTTP 200. Body echoes job == "zion resident" and contains updatedAt as an ISO-8601 timestamp. The name field is either absent or unchanged from the previous value. Response time < 3 s. Content-Type starts with application/json.

---

## Test Case ID: TC-REQRES-022
Title: GET /api/unknown returns paginated resource list with color metadata
Module: Resources
Actor: API consumer
Label: Functional
Type: Functional
Priority: Medium

Steps:
1. Send GET /api/unknown with header x-api-key from .env.

Expected Result:
HTTP 200. Body contains page (int), per_page (int), total (int), total_pages (int), and data (non-empty array). Each data item has id (int), name (string), year (int), color (hex string matching ^#[0-9a-fA-F]{6}$), and pantone_value (string). support.url present. Response time < 3 s. Content-Type starts with application/json.

---

## Test Case ID: TC-REQRES-023
Title: PATCH /api/users/2 updates multiple fields and echoes them
Module: Users
Actor: API consumer
Label: Functional
Type: Functional
Priority: Medium

Steps:
1. Send PATCH /api/users/2 with body {"name":"morpheus","job":"freed mind"} and header x-api-key from .env.

Expected Result:
HTTP 200. Body echoes name == "morpheus" and job == "freed mind" exactly, and contains updatedAt as an ISO-8601 timestamp. Response time < 3 s. Content-Type starts with application/json.

---

## Test Case ID: TC-REQRES-024
Title: PATCH /api/users/2 with empty body returns only updatedAt
Module: Users
Actor: API consumer
Label: Functional
Type: Functional
Priority: Medium

Steps:
1. Send PATCH /api/users/2 with body {} and header x-api-key from .env.

Expected Result:
HTTP 200. Body contains updatedAt as an ISO-8601 timestamp. Body contains no user-attribute keys other than updatedAt (name and job are absent or empty). Response time < 3 s. Content-Type starts with application/json.

---

## Test Case ID: TC-REQRES-025
Title: GET /api/unknown?page=2 returns explicit page within bounds
Module: Resources
Actor: API consumer
Label: Functional
Type: Functional
Priority: Medium

Steps:
1. Send GET /api/unknown?page=2 with header x-api-key from .env.

Expected Result:
HTTP 200. Body has page == 2. per_page, total, total_pages, and support are present, and any items present in data match the documented resource schema (id, name, year, color matching ^#[0-9a-fA-F]{6}$, pantone_value). Response time < 3 s. Content-Type starts with application/json.

---

## Test Case ID: TC-REQRES-026
Title: GET /api/unknown?page=999 returns 200 with empty data
Module: Resources
Actor: API consumer
Label: Functional
Type: Functional
Priority: Medium

Steps:
1. Send GET /api/unknown?page=999 with header x-api-key from .env.

Expected Result:
HTTP 200 (not 404). Body has page == 999 and data is an empty array. total and total_pages remain present and >= 1 (catalog size is not zero). Response time < 3 s. Content-Type starts with application/json.

---
