# SPEC — Reqres.in Public Test API

**Status:** Draft v0.1  
**Source of truth:**  

- Public documentation: [https://reqres.in/](https://reqres.in/)  
- User-supplied Postman reference (anchor endpoint `GET /api/users/2`):  
[https://www.postman.com/lunar-meteor-471360/kishore-api-test/request/gbelkk0/https-reqres-in-api-users-2](https://www.postman.com/lunar-meteor-471360/kishore-api-test/request/gbelkk0/https-reqres-in-api-users-2)  
- This SPEC captures the publicly documented contract that the reqres.in service exposes for QA practice; behaviour beyond what reqres.in publishes is marked **Clarification Needed** and not assumed.

**Primary surface:** **API** (REST/JSON over HTTPS).  
**Out of scope:** Web UI, mobile UI, performance benchmarking, security/penetration testing.

---

## 1. System under test


| Item        | Value                                                                          |
| ----------- | ------------------------------------------------------------------------------ |
| Base URL    | `https://reqres.in`                                                            |
| Protocol    | HTTPS                                                                          |
| Format      | JSON (`application/json`)                                                      |
| Auth header | `x-api-key: reqres-free-v1` (required by the live `reqres.in` host since 2024) |
| Rate limit  | Not formally published — **Clarification Needed** before stress runs           |


> All endpoints in this SPEC are mounted under `/api`.

---

## 2. Endpoints in scope

### 2.1 Users


| #             | Method | Path                                          | Purpose               | Documented success status      |
| ------------- | ------ | --------------------------------------------- | --------------------- | ------------------------------ |
| U-LIST        | GET    | `/api/users?page={n}`                         | List users, paginated | `200 OK`                       |
| U-GET         | GET    | `/api/users/{id}`                             | Single user by id     | `200 OK`                       |
| U-GET-MISSING | GET    | `/api/users/{id}` (id with no row, e.g. `23`) | Single user not found | `404 Not Found`                |
| U-CREATE      | POST   | `/api/users`                                  | Create user           | `201 Created`                  |
| U-PUT         | PUT    | `/api/users/{id}`                             | Replace user          | `200 OK`                       |
| U-PATCH       | PATCH  | `/api/users/{id}`                             | Partial update        | `200 OK`                       |
| U-DELETE      | DELETE | `/api/users/{id}`                             | Delete user           | `204 No Content`               |
| U-DELAY       | GET    | `/api/users?delay={s}`                        | Delayed list response | `200 OK` after `delay` seconds |


### 2.2 Resources (`unknown`)


| #             | Method | Path                            | Purpose                   | Documented success status |
| ------------- | ------ | ------------------------------- | ------------------------- | ------------------------- |
| R-LIST        | GET    | `/api/unknown`                  | List resources            | `200 OK`                  |
| R-GET         | GET    | `/api/unknown/{id}`             | Single resource           | `200 OK`                  |
| R-GET-MISSING | GET    | `/api/unknown/{id}` (e.g. `23`) | Single resource not found | `404 Not Found`           |


### 2.3 Auth


| #            | Method | Path                                 | Purpose                     | Documented success status                                                           |
| ------------ | ------ | ------------------------------------ | --------------------------- | ----------------------------------------------------------------------------------- |
| A-REG-OK     | POST   | `/api/register`                      | Register existing demo user | `200 OK` with `{ id, token }`                                                       |
| A-REG-FAIL   | POST   | `/api/register` (missing `password`) | Register validation failure | `400 Bad Request` with `{ error: "Missing password" }`                              |
| A-REG-FAIL2  | POST   | `/api/register` (unknown email)      | Register validation failure | `400 Bad Request` with `{ error: "Note: Only defined users succeed registration" }` |
| A-LOGIN-OK   | POST   | `/api/login`                         | Login existing demo user    | `200 OK` with `{ token }`                                                           |
| A-LOGIN-FAIL | POST   | `/api/login` (missing `password`)    | Login validation failure    | `400 Bad Request` with `{ error: "Missing password" }`                              |


---

## 3. Documented response shapes

### 3.1 `GET /api/users/{id}` (anchor endpoint from the Postman link)

```json
{
  "data": {
    "id": 2,
    "email": "janet.weaver@reqres.in",
    "first_name": "Janet",
    "last_name": "Weaver",
    "avatar": "https://reqres.in/img/faces/2-image.jpg"
  },
  "support": {
    "url": "https://contentcaddy.io?utm_source=reqres&utm_medium=json&utm_campaign=referral",
    "ref": "Tired of writing endless social media content? Let Content Caddy generate it for you."
  }
}
```

Required keys (asserted by tests): `data.id`, `data.email`, `data.first_name`, `data.last_name`, `data.avatar`, `support.url`.

### 3.2 `GET /api/users?page={n}`

```json
{
  "page": 2,
  "per_page": 6,
  "total": 12,
  "total_pages": 2,
  "data": [ { "id": 7, "email": "...", "first_name": "...", "last_name": "...", "avatar": "..." } ],
  "support": { "url": "...", "text": "..." }
}
```

### 3.3 `POST /api/users` request / response

Request:

```json
{ "name": "morpheus", "job": "leader" }
```

Response (`201`):

```json
{ "name": "morpheus", "job": "leader", "id": "<server-generated string>", "createdAt": "<ISO-8601 timestamp>" }
```

### 3.4 `PUT` / `PATCH /api/users/{id}` response

```json
{ "name": "morpheus", "job": "zion resident", "updatedAt": "<ISO-8601 timestamp>" }
```

### 3.5 `POST /api/login` / `POST /api/register` (success)

```json
{ "id": 4, "token": "QpwL5tke4Pnpja7X4" }
```

### 3.6 Validation failure (400)

```json
{ "error": "Missing password" }
```

---

## 4. Functional requirements (testable)


| FR-ID | Requirement                                                                                                                                                                                                                                                  | Source                                       |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| FR-01 | `GET /api/users?page=2` returns `200`, body contains `page`, `per_page`, `total`, `total_pages`, and `data` array with up to `per_page` user records.                                                                                                        | reqres.in docs                               |
| FR-02 | `GET /api/users/2` returns `200` with the schema in §3.1.                                                                                                                                                                                                    | Postman ref                                  |
| FR-03 | `GET /api/users/{id}` for an unallocated id returns `404` with empty JSON body `{}`.                                                                                                                                                                         | reqres.in docs                               |
| FR-04 | `POST /api/users` with `{name, job}` returns `201` and echoes `name`, `job`, plus server-assigned `id` and ISO-8601 `createdAt`.                                                                                                                             | reqres.in docs                               |
| FR-05 | `PUT /api/users/{id}` returns `200` with echoed `name`, `job`, and ISO-8601 `updatedAt`.                                                                                                                                                                     | reqres.in docs                               |
| FR-06 | `PATCH /api/users/{id}` returns `200` with echoed updated fields and ISO-8601 `updatedAt`.                                                                                                                                                                   | reqres.in docs                               |
| FR-07 | `DELETE /api/users/{id}` returns `204` with empty body.                                                                                                                                                                                                      | reqres.in docs                               |
| FR-08 | `GET /api/users?delay=3` returns `200` no sooner than ~3 seconds after request start.                                                                                                                                                                        | reqres.in docs                               |
| FR-09 | `GET /api/unknown` returns `200` with paginated list of resources (each item has `id`, `name`, `year`, `color`, `pantone_value`).                                                                                                                            | reqres.in docs                               |
| FR-10 | `GET /api/unknown/{id}` returns `200` for a valid id, `404` for an unknown id (e.g. `23`).                                                                                                                                                                   | reqres.in docs                               |
| FR-11 | `POST /api/register` with valid `email`+`password` returns `200` with `id`+`token`.                                                                                                                                                                          | reqres.in docs                               |
| FR-12 | `POST /api/register` with missing `password` returns `400` and `{ "error": "Missing password" }`.                                                                                                                                                            | reqres.in docs                               |
| FR-13 | `POST /api/register` with email not on the allow-list returns `400` and the documented `Note: Only defined users succeed registration` error.                                                                                                                | reqres.in docs                               |
| FR-14 | `POST /api/login` with valid credentials returns `200` and a non-empty `token`.                                                                                                                                                                              | reqres.in docs                               |
| FR-15 | `POST /api/login` with missing `password` returns `400` and `{ "error": "Missing password" }`.                                                                                                                                                               | reqres.in docs                               |
| FR-16 | All JSON responses use `Content-Type: application/json` and the host echoes a `Content-Length` (or chunked encoding) consistent with the body.                                                                                                               | HTTP norms                                   |
| FR-17 | Live host enforces `x-api-key` on **app/premium** endpoints (e.g. `GET /api/collections`); missing key yields `401`. The classic resource endpoints (`/api/users`, `/api/users/{id}`, `/api/unknown`) remain accessible without a key (observed 2026-04-23). | reqres.in 2024+ behaviour, verified by probe |


---

## 5. Boundary and equivalence partitions


| Field / parameter                 | Partitions / boundaries                                                                                                                 |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `page` query                      | `0`, `1` (min valid), `2` (last valid documented), `3` (beyond last → empty `data`), negative, non-numeric                              |
| `id` path                         | `1` (min valid), `12` (last valid documented user), `13`–`22` (returns 404 today), `23` (canonical missing), `0`, negative, non-numeric |
| `delay` query                     | `0`, `1` (small), `3` (canonical), values > test timeout (treat as failure / clarification)                                             |
| `name` / `job` body               | empty string, very long string (e.g. > 1k chars), unicode, omitted (Clarification Needed — current reqres.in echoes whatever is sent)   |
| `email` for `register`/`login`    | omitted, empty, malformed, unknown account, known account (`eve.holt@reqres.in`)                                                        |
| `password` for `register`/`login` | omitted, empty, present                                                                                                                 |


---

## 6. Non-functional considerations

- **Latency:** No formal SLO published — **Clarification Needed**. Tests assert only that the `delay` parameter is honoured (>= requested seconds) and that other calls return within the test request timeout (default 15s).
- **Stability:** Live host shared with the public — flakiness is possible. Tests must be **idempotent** and avoid asserting on data mutation persistence (the API is mock-style; created records are not retained).
- **Security:** No PII in test data. Only the documented demo user `eve.holt@reqres.in` is used for register/login.

---

## 7. Clarification Needed (do not assume)


| #    | Question                                                                                             | Why it matters                                           |
| ---- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| C-01 | Are `name`/`job` validated server-side (length, type, required)? Today both appear optional.         | Affects negative-validation cases for `POST /api/users`. |
| C-02 | What is the canonical list of "defined" users for `/api/register` success?                           | Without it, only `eve.holt@reqres.in` is asserted.       |
| C-03 | What is the rate limit / quota on `x-api-key: reqres-free-v1`?                                       | Avoids false negatives in CI.                            |
| C-04 | Does the host return a stable `404` body shape for missing users (`{}` vs `null` vs error envelope)? | Drives strict negative assertions.                       |
| C-05 | Is the `delay` parameter capped server-side?                                                         | Bounds the boundary test value.                          |


These items are blocking strict assertions but **not** blocking the smoke/positive coverage.