# ERR — Error contract (ProblemDetails)

Sources: [tech overview § Errors](../../tech/overview.md#errors-problemdetails), [architecture § 6](../../design/architecture.md#6-errors-problemdetails),
[architecture § 3.3](../../design/architecture.md#33-error-catalog), [tech overview § Data fetching](../../tech/overview.md#data-fetching).

## Shape

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ERR-001 | Given any error (one per status: 400, 401, 403, 404, 405, 409, 429, 500), then the body is `application/problem+json` with `type = "https://httpstatuses.io/<status>"`, `title` (400 "Validation failed", 401 "Unauthorized", 403 "Forbidden", 404 "Not found", 405 "Method not allowed", 409 "Conflict", 429 "Too many requests", 500 "Unexpected error"), `status`, `detail`, `instance` (the request path), `code`, `errors[]` and `traceId` | P0 | api | [tech overview § Errors](../../tech/overview.md#errors-problemdetails) |
| ERR-002 | Given `POST /drugs` with a valid `categoryId`, an empty name and an invalid default dosing, then 400 with `code: "nameRequired"` and `errors` = `[{ nameRequired, field: "name" }, { invalidDosing, field: "defaultDosing" }]` in that order, each with a `description` (without a category, `categoryRequired` would come third) | P0 | api | [tech overview § Errors](../../tech/overview.md#errors-problemdetails), [design § 7](../../design/m1.7-shared-catalog.md#7-errors-new-and-renamed) |
| ERR-003 | Given any error, then `detail` = the first error's English description | P2 | api | [architecture § 6](../../design/architecture.md#6-errors-problemdetails) |
| ERR-004 | Given two failing requests, then each has a non-empty, different `traceId` | P2 | api | [architecture § 6](../../design/architecture.md#6-errors-problemdetails) |
| ERR-005 | Given a successful response, then it is plain data (no ProblemDetails fields) | P2 | api | [architecture § 8](../../design/architecture.md#8-conventions-summary) |
| ERR-006 | Given a 201 Created (e.g. `POST /drugs`), then `Location` is lowercase (`/api/v1/drugs/{id}`) | P2 | api | [architecture § Part 3](../../design/architecture.md#part-3-what-was-done) |

## Status by error type

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ERR-007 | Given no or an invalid token, then 401 `unauthorized` in the same ProblemDetails shape (from the JWT handler) | P0 | api | [tech overview § Errors](../../tech/overview.md#errors-problemdetails) |
| ERR-008 | Given 403 `clinicSuspended` or `staffInactive` from login or the clinic picker, then the ProblemDetails also has `clinicNames` (a string array) and the rest of the shape is unchanged; every other error (incl. `noAccess`, and `clinicSuspended` from a request inside a clinic) has no `clinicNames` | P1 | api | [tech overview § Errors](../../tech/overview.md#errors-problemdetails) |
| ERR-009 | Given an MVC bare status not produced by `ApiProblemFactory` directly, then it is completed with `code` from the status (401 `unauthorized`, 403 `forbidden`, 404 `notFound`, 405 `methodNotAllowed`, 409 `conflict`, 429 `tooManyRequests`, 5xx `unexpected`, other `invalidRequest`) | P2 | unit | [architecture § 6](../../design/architecture.md#6-errors-problemdetails) |

## Invalid bodies

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ERR-010 | Given a request the model binding can't read (malformed JSON on `POST /drugs`, or unreadable query values: `GET /drugs?page=first&pageSize=many`), then 400 `invalidRequest` with one error per model-state error, each with its `field` (the query case: two errors, on `page` and `pageSize`) | P1 | api | [tech overview § Errors](../../tech/overview.md#errors-problemdetails) |
| ERR-011 | Given a wrong type (e.g. `name: 123`, `items: "x"`), then 400 `invalidRequest` with the field named | P1 | api | [tech overview § Errors](../../tech/overview.md#errors-problemdetails) |
| ERR-012 | Given an empty body on `POST /drugs` and `POST /auth/otp/verify`, then 400 `invalidRequest` | P1 | api | [tech overview § Errors](../../tech/overview.md#errors-problemdetails) |
| ERR-013 | Given a malformed body outside Development (the Testing environment), then each error keeps its `field` but the description is generic (no parser message, no CLR type names) | P1 | api | [architecture § 6](../../design/architecture.md#6-errors-problemdetails) |
| ERR-014 | Given a malformed body in Development, then each error carries the parser's message | P2 | api | [architecture § 6](../../design/architecture.md#6-errors-problemdetails) |

## Routing

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ERR-015 | Given `GET /api/v1/unknown`, then 404 `notFound` ProblemDetails (never the SPA's `index.html`) | P0 | api | [tech overview § Errors](../../tech/overview.md#errors-problemdetails) |
| ERR-016 | Given a non-GET method on an unknown `/api` route (e.g. `POST /api/v1/unknown`), then 405 `methodNotAllowed` (documented quirk) | P2 | api | [architecture § Carry-over](../../design/architecture.md#carry-over-to-m15) |
| ERR-017 | Given a wrong method on a known route (e.g. `PATCH /api/v1/drugs/1`, `DELETE /api/v1/permissions`), then 405 `methodNotAllowed` ProblemDetails | P1 | api | [tech overview § Errors](../../tech/overview.md#errors-problemdetails) |
| ERR-018 | Given an id that is not a whole number in any `{id:int}` route (`/api/v1/drugs/abc`, `/api/v1/protocols/abc`, `/api/v1/drugs/abc/protocols`, the admin clinic/role/staff routes), then the methods that route has (`GET`, `PUT`, `DELETE` on `/drugs/abc`; `POST` on `/admin/clinics/abc/suspend`) and `GET` always → 404 `notFound`, the other methods (`POST`, `PATCH` on `/drugs/abc`; `PUT` on `/admin/clinics/abc/suspend`) → 405 `methodNotAllowed` ProblemDetails | P2 | api | [tech overview § Errors](../../tech/overview.md#errors-problemdetails) |
| ERR-019 | Given a client route (e.g. `/drugs`, `/protocols/5`) requested from the server, then 200 `index.html` (deep links and reloads work) | P1 | api+e2e | [tech overview § Runtime](../../tech/overview.md#runtime-architecture) |

## Unexpected errors

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ERR-020 | Given an unhandled exception outside Development, then 500 `unexpected` ProblemDetails with no exception message or stack | P1 | api | [tech overview § Errors](../../tech/overview.md#errors-problemdetails) |
| ERR-021 | Given an unhandled exception in Development, then 500 with `detail` = the message and `exception` = the full text | P2 | api | [architecture § 6](../../design/architecture.md#6-errors-problemdetails) |
| ERR-022 | Given a 500 on an action (e.g. saving a drug or protocol), then the toast «حدث خطأ ما. حاول مرة أخرى.» (en "Something went wrong. Please try again.") | P1 | ui | [tech overview § Conventions](../../tech/overview.md#conventions) |

## Reading errors in the SPA

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ERR-023 | Given an axios error with a ProblemDetails body, then `toApiError` returns `{ status, code, errors, traceId }`; without an HTTP response, `null` | P1 | unit | [tech overview § Data fetching](../../tech/overview.md#data-fetching) |
| ERR-024 | Given a code with an `errors.<code>` key, then `getErrorMessage` returns that translation | P1 | unit | [tech overview § Data fetching](../../tech/overview.md#data-fetching) |
| ERR-025 | Given a 404 whose code has no key, then `errors.notFound`; no response, then `errors.network`; anything else, then `errors.generic` | P1 | unit | [tech overview § Data fetching](../../tech/overview.md#data-fetching) |
| ERR-026 | Given a transport code (`unauthorized`, `invalidRequest`, `conflict`, `methodNotAllowed`, `unexpected`) or `noContexts`, then `errors.generic` (they have no keys on purpose) | P1 | unit | [tech overview § Conventions](../../tech/overview.md#conventions) |
| ERR-027 | Given errors on `name` and `owner.phone`, then `getFieldErrors` maps each field to the translated message of its first error, and `getOtherErrors(inputFields)` returns the messages no input shows | P1 | unit | [tech overview § Data fetching](../../tech/overview.md#data-fetching) |
| ERR-028 | Given an error with `clinicNames` ["A", "B"], then `getErrorMessage` uses `errors.<code>_named` with `count` 2 and the names quoted (`common.quotedName`) and joined by `Intl.ListFormat` in the UI language («A» و«B» / “A” and “B”); without `clinicNames`, `errors.<code>` («هذه العيادة موقوفة.» / "This clinic is disabled.", «تم إيقاف حسابك. تواصل مع مالك العيادة.») | P1 | unit | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| ERR-029 | Given a ProblemDetails body, then `toApiError` reads `clinicNames` (non-string entries dropped; missing → `[]`) | P2 | unit | [tech overview § Errors](../../tech/overview.md#errors-problemdetails) |
| ERR-030 | Given every API error code other than the transport codes and `noContexts` (the 11 `template*` codes included: TPL-244), then the English and the Arabic texts both have `errors.<code>` | P1 | unit | [tech overview § Conventions](../../tech/overview.md#conventions) |
| ERR-031 | Given the API is unreachable, when an action is done (e.g. saving a drug or protocol), then the toast «تعذّر الاتصال بالخادم. تحقّق من الاتصال.» (en "Can't reach the server. Check your connection.") and the form keeps the typed data | P1 | ui+e2e | [tech overview § Data fetching](../../tech/overview.md#data-fetching) |
| ERR-032 | Given a query fails with a network error or 5xx, then it is retried once; with a 4xx, it is not retried | P1 | ui | [tech overview § Data fetching](../../tech/overview.md#data-fetching) |
