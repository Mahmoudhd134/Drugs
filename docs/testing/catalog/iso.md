# ISO — Clinic isolation

Sources: [clinic-scoping business](../../features/clinic-scoping/business.md), [clinic-scoping tech](../../features/clinic-scoping/tech.md),
[tech overview § Conventions](../../tech/overview.md#conventions), [auth business § القواعد](../../features/auth/business.md#القواعد-التشغيلية).
Setup for the API cases: clinics A and B, each with its own drugs and protocols; the caller is staff of A with every
permission (Owner) unless stated.

## Catalog routes across clinics (API)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ISO-001 | Given an A token, when `GET /drugs`, then A's own drugs and the active shared drugs are listed and `totalCount` = A's own + the shared ones (the baseline's 23,414), never B's own; with `source=own`, only A's drugs and `totalCount` counts only them | P0 | api | [clinic-scoping tech § API](../../features/clinic-scoping/tech.md#api), [design D1](../../design/m1.7-shared-catalog.md#d1-one-drugs-table-clinicid-null--shared) |
| ISO-002 | Given a drug name that exists only in B (also absent from the shared catalog: names, hidden Arabic names, ingredients, category names), when A searches for it, then no results | P0 | api | [clinic-scoping § السيناريوهات](../../features/clinic-scoping/business.md#سيناريوهات-الاستخدام), [design D7](../../design/m1.7-shared-catalog.md#d7-search-and-the-tree) |
| ISO-003 | Given B's drug id, when A calls `GET /drugs/{id}`, then 404 `notFound` | P0 | api | [clinic-scoping § القواعد](../../features/clinic-scoping/business.md#القواعد-التشغيلية) |
| ISO-004 | Given B's drug id, when A calls `PUT /drugs/{id}` with a valid body, then 404 `notFound` and B's drug is unchanged | P0 | api | [clinic-scoping tech § API](../../features/clinic-scoping/tech.md#api) |
| ISO-005 | Given B's drug id, when A calls `DELETE /drugs/{id}`, then 404 and B's drug and B's protocol lines using it are intact | P0 | api | [clinic-scoping tech § API](../../features/clinic-scoping/tech.md#api) |
| ISO-006 | Given B's drug id, when A calls `GET /drugs/{id}/protocols`, then 200 `[]` | P1 | api | [clinic-scoping tech § API](../../features/clinic-scoping/tech.md#api) |
| ISO-007 | Given an A token, when `GET /protocols`, then only A's protocols, and their items name only A's own drugs or shared drugs, never B's own | P0 | api | [clinic-scoping tech § API](../../features/clinic-scoping/tech.md#api), [design § 6](../../design/m1.7-shared-catalog.md#6-clinic-isolation-after-m17) |
| ISO-008 | Given B's protocol id, when A calls `GET /protocols/{id}`, then 404 `notFound` | P0 | api | [clinic-scoping tech § API](../../features/clinic-scoping/tech.md#api) |
| ISO-009 | Given B's protocol id, when A calls `PUT /protocols/{id}` with A's drugs, then 404 and B's protocol is unchanged | P0 | api | [clinic-scoping tech § API](../../features/clinic-scoping/tech.md#api) |
| ISO-010 | Given B's protocol id, when A calls `PUT /protocols/{id}` with a B drug in `items`, then 400 `drugNotFound` (checked before the 404) and nothing changes | P2 | api | [protocols tech § Backend](../../features/protocols/tech.md#backend-clinichubapplicationfeaturescatalogprotocols) |
| ISO-011 | Given B's protocol id, when A calls `DELETE /protocols/{id}`, then 404 and B's protocol is intact | P0 | api | [clinic-scoping tech § API](../../features/clinic-scoping/tech.md#api) |
| ISO-012 | Given A creates a protocol whose `items` hold a B drug id, then 400 `drugNotFound` and no protocol is created | P0 | api | [clinic-scoping § القواعد](../../features/clinic-scoping/business.md#القواعد-التشغيلية) |
| ISO-013 | Given A's own protocol, when A saves it with a B drug added, then 400 `drugNotFound` and the protocol is unchanged | P0 | api | [clinic-scoping tech § API](../../features/clinic-scoping/tech.md#api) |
| ISO-014 | Given a B drug id and an id that never existed, when A asks for each, then both answers are identical (404 `notFound`, same shape): another clinic's row is indistinguishable from a missing one | P1 | api | [clinic-scoping § القواعد](../../features/clinic-scoping/business.md#القواعد-التشغيلية) |
| ISO-015 | Given A creates a drug, then it is stored with A's `ClinicId` and B can't see it | P0 | api | [clinic-scoping § السيناريوهات](../../features/clinic-scoping/business.md#سيناريوهات-الاستخدام) |
| ISO-016 | Given A creates a protocol, then the protocol and each of its lines are stored with A's `ClinicId` | P1 | api | [clinic-scoping tech § Backend](../../features/clinic-scoping/tech.md#backend) |
| ISO-017 | Given the template's own drug and protocol ids, when A asks for them (GET/PUT/DELETE), then 404, and A's own list (`source=own`) doesn't contain the template rows (A's copies have their own ids); shared drug ids are the same in A and the template by design (not copies) | P0 | api | [clinic-scoping § القواعد](../../features/clinic-scoping/business.md#القواعد-التشغيلية), [design D1](../../design/m1.7-shared-catalog.md#d1-one-drugs-table-clinicid-null--shared) |
| ISO-018 | Given A has a protocol, when A calls `GET /drugs/{id}/protocols` for one of its drugs, then only A's protocol names are listed | P2 | api | [clinic-scoping tech § API](../../features/clinic-scoping/tech.md#api) |
| ISO-044 | Given A's own drug id, when B calls `GET /drugs/{id}`, `/drugs/{id}/protocols`, PUT or DELETE, then 404, identical to a missing id (shared drugs changed nothing for own drugs) | P0 | api | [design § 6](../../design/m1.7-shared-catalog.md#6-clinic-isolation-after-m17) |
| ISO-045 | Given A's own drug, when B creates a protocol with it, then 400 `drugNotFound`; with a shared drug instead → 201 | P0 | api | [design § 6](../../design/m1.7-shared-catalog.md#6-clinic-isolation-after-m17) |
| ISO-046 | Given `GET /admin/drugs?search=<A's own drug name>`, then nothing (the platform filter hides own drugs from the super admin's catalog search too) | P1 | api | [design § 6](../../design/m1.7-shared-catalog.md#6-clinic-isolation-after-m17) |
| ISO-047 | Given the drugs page with `source=own&categoryId=X` and an open tree, when switching from A to B, then B's data under the same filters, never a moment of A's (ISO-040 with the per-bucket queries) | P1 | e2e | ISO-040 |

## The clinic comes from the token only

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ISO-019 | Given an A token, when `POST /drugs` or `PUT /drugs/{id}` carries `clinicId: B` in the body, then it is ignored (the row is A's) | P0 | api | [tech overview § Conventions](../../tech/overview.md#conventions) |
| ISO-020 | Given an A token, when a catalog request carries `?clinicId=B`, then it is ignored (A's data) | P1 | api | [tech overview § Conventions](../../tech/overview.md#conventions) |
| ISO-021 | Given an A token, when a request carries the old `X-Dev-Clinic-Id: B` header (Development too), then it is ignored (A's data) | P1 | api | [clinic-scoping tech § Backend](../../features/clinic-scoping/tech.md#backend) |
| ISO-022 | Given an A access token, when the same session switches to B, then the old token still reads A only (the token's `clinic_id` decides, until it expires) | P1 | api | [auth tech § Summary](../../features/auth/tech.md#summary) |
| ISO-023 | Given a token signed with the test key whose `clinic_id` is B but whose `staff_id` belongs to A, when it reads `/drugs`, then 403 `noAccess` and no B data | P0 | api | [access tech § Backend](../../features/access/tech.md#backend) |
| ISO-024 | Given a token signed with the test key with B's `clinic_id` and no `staff_id`, for a user who is not a super admin, then 403 `noAccess` | P1 | api | [access tech § Backend](../../features/access/tech.md#backend) |

## Template clinic

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ISO-025 | Given the super admin in the template, when they list drugs and protocols, then the template's own drugs + every active shared drug (CAT-014), and only the template's protocols | P1 | api | [clinic-scoping § القواعد](../../features/clinic-scoping/business.md#القواعد-التشغيلية), [design § 8](../../design/m1.7-shared-catalog.md#8-edge-cases-decided-here) |
| ISO-026 | Given clinic A created from the template, when the super admin edits or deletes a template own drug or protocol, then A's copy is unchanged (shared drugs aren't editable from the template) | P0 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية), [design D2](../../design/m1.7-shared-catalog.md#d2-writes-shared-rows-only-through-the-admin-catalog-use-cases) |
| ISO-027 | Given clinic A created from the template, when A edits or deletes its copy (its own-drug copies and protocols), then the template is unchanged; shared drugs aren't copies and A can't edit them | P0 | api | [clinic-scoping § القواعد](../../features/clinic-scoping/business.md#القواعد-التشغيلية), [design D2](../../design/m1.7-shared-catalog.md#d2-writes-shared-rows-only-through-the-admin-catalog-use-cases) |
| ISO-028 | Given the template was edited, when a new clinic is created afterwards, then it gets the edited template own drugs and protocols; protocol lines on shared drugs keep the same shared ids (CAT-219) | P1 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية), [design § 9 M1.7b](../../design/m1.7-shared-catalog.md#9-sub-features) |
| ISO-029 | Given staff of any clinic, then the template never appears in their contexts, picker or lists | P0 | api+e2e | [clinic-scoping § القواعد](../../features/clinic-scoping/business.md#القواعد-التشغيلية) |

## Database guards

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ISO-030 | Given no clinic in the request context, when clinic-owned rows are queried, then none are returned (the filter fails closed); `Drugs` returns only the shared rows | P1 | api | [clinic-scoping tech § Backend](../../features/clinic-scoping/tech.md#backend), [design D1](../../design/m1.7-shared-catalog.md#d1-one-drugs-table-clinicid-null--shared) |
| ISO-031 | Given no clinic in the request context, when a clinic-owned row is saved, then `InvalidOperationException` and nothing is written; for `Drug`, adding a row with no clinic throws unless inside `UseSharedCatalog()` (CAT-025), and an own drug (`ClinicId` set) is refused even inside `UseSharedCatalog()` | P1 | api | [clinic-scoping tech § Backend](../../features/clinic-scoping/tech.md#backend), [design D2](../../design/m1.7-shared-catalog.md#d2-writes-shared-rows-only-through-the-admin-catalog-use-cases) |
| ISO-032 | Given clinic A in context, when a row with `ClinicId = B` is added, or a row loaded from B (ignoring the filter) is modified or deleted, then the save throws; so does a shared row modified in a clinic context or deleted in any context (CAT-024, CAT-026), a `ClinicId` change (CAT-027), a dosing on a shared row or an own row marked withdrawn (CAT-028) | P1 | api | [clinic-scoping tech § Backend](../../features/clinic-scoping/tech.md#backend), [design D2](../../design/m1.7-shared-catalog.md#d2-writes-shared-rows-only-through-the-admin-catalog-use-cases) |
| ISO-033 | Given A's protocol, when `PUT /protocols/{id}` replaces a stored line's drug with B's own drug id, then 400 `drugNotFound` and the stored lines are unchanged: `FK_ProtocolItems_Drugs_DrugId_ClinicId` no longer exists and nothing in the database replaces it, the protocol handlers look drugs up through the clinic filter (direct SQL is not guarded) | P1 | api | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model), [design D4](../../design/m1.7-shared-catalog.md#d4-protocol-lines-and-the-guards) |
| ISO-034 | Given raw SQL, when a protocol item with A's `ClinicId` points to B's protocol, then the insert fails on `FK_ProtocolItems_Protocols_ProtocolId_ClinicId` | P1 | api | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |
| ISO-035 | Given raw SQL, when a staff role links A's staff to B's role, then the insert fails (composite FK `(RoleId, ClinicId)` → `Roles`) | P1 | api | [access tech § Data model](../../features/access/tech.md#data-model) |
| ISO-036 | Given a template already exists, when a second clinic with `IsTemplate = true` is inserted, then the partial unique index rejects it | P2 | api | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |

## Timestamps

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ISO-037 | Given a new drug, protocol or line, then `CreatedAt = UpdatedAt` = now (UTC) | P2 | api | [clinic-scoping tech § Backend](../../features/clinic-scoping/tech.md#backend) |
| ISO-038 | Given a drug edit, then only `UpdatedAt` moves (`CreatedAt` kept), also for a dosing-only change | P2 | api | [clinic-scoping tech § Backend](../../features/clinic-scoping/tech.md#backend) |
| ISO-039 | Given a protocol save that changes only its lines, then the protocol's `UpdatedAt` moves | P2 | api | [clinic-scoping tech § Backend](../../features/clinic-scoping/tech.md#backend) |
| ISO-048 | Given a row that belongs to a clinic or to none, when it is added, then it gets the clinic it is added in, or none, and is seen only from there | P0 | api | [operations tech § Data model](../../features/operations/tech.md#data-model) |
| ISO-049 | Given such a row of another clinic, or of none, then code can't change, delete or move it from elsewhere, nor add one for another clinic: it throws and nothing is written | P0 | api | [operations tech § Data model](../../features/operations/tech.md#data-model) |
| ISO-050 | Given one scope that goes from one clinic to another and back, then the current clinic told to the modules, its name and whether it is a trial clinic, is each time the one it is in, and none outside any | P0 | api | [foundation tech § Places](../../features/foundation/tech.md#places) |

## In the browser

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ISO-040 | Given a user on A's drugs page, when they switch to B, then only B's own drugs (+ the shared ones) and B's protocols show, with no moment of A's data (no A own drug or protocol ever shows; cache cleared, in-flight queries cancelled) | P0 | e2e | [auth tech § Frontend](../../features/auth/tech.md#frontend), [design § 6](../../design/m1.7-shared-catalog.md#6-clinic-isolation-after-m17) |
| ISO-041 | Given a slow A query in flight, when the context switches to B, then its answer never renders in B | P1 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| ISO-042 | Given a prescription line added in A, when the user switches to B, then B's prescription is its own (empty at first); back in A, the line is still there (`prescription.lines.<clinicId>`) | P0 | e2e | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| ISO-043 | Given A's user opens the URL of B's protocol (`/protocols/{B id}`), then «هذا العنصر لم يعد موجودًا.» (en "This item no longer exists.") | P1 | e2e | [clinic-scoping § الرسائل](../../features/clinic-scoping/business.md#الرسائل-التي-تظهر-للمستخدم) |
