# TRIAL — Trial clinics

Sources: [clinic-scoping tech](../../features/clinic-scoping/tech.md), [platform-admin tech § Dev seed](../../features/platform-admin/tech.md#dev-seed).
A trial clinic has `IsTrial = true`; no endpoint makes one, so the tests provision it as the development seed does. "Ordinary" = `IsTrial = false`.
"Never changed" covers normal saves, not bulk updates or raw SQL.

## The mark

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TRIAL-001 | Given a clinic created through `POST /admin/clinics`, then its stored `IsTrial` is false | P0 | api | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |
| TRIAL-002 | Given a row inserted by SQL without the column, then `IsTrial` is false; given an explicit NULL, then the database refuses it (required) | P1 | api | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |
| TRIAL-003 | Given a clinic inserted with `IsTrial = true`, then it is stored and read back as true | P1 | api | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |
| TRIAL-004 | Given a stored ordinary clinic, when the application sets `IsTrial = true` and saves, then the save throws and the row is unchanged | P0 | api | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |
| TRIAL-005 | Given a stored trial clinic, when the application sets `IsTrial = false` and saves, then the save throws and the row is unchanged | P0 | api | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |
| TRIAL-006 | Given a trial clinic, when it is renamed, suspended, activated and soft deleted through the admin API, then each succeeds and `IsTrial` stays true; the same on an ordinary clinic keeps false | P0 | api | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |
| TRIAL-007 | Given the application's code outside the migrations, then no bulk update and no SQL names `IsTrial`: they would pass by the save that refuses to change it | P2 | unit | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |
| TRIAL-008 | Given an insert with `IsTemplate` and `IsTrial` both true, then the check constraint refuses it | P0 | api | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |
| TRIAL-009 | Given the stored template, when SQL sets its `IsTrial` to true, or sets `IsTemplate` to true on a trial clinic, then the check constraint refuses it | P1 | api | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |

## No way in, nothing shown

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TRIAL-010 | Given `POST /admin/clinics` with an extra `isTrial: true` (also `IsTrial`, and inside `owner`), then the answer is the one the same body gives without it, and the stored `IsTrial` is false | P0 | api | [platform-admin tech](../../features/platform-admin/tech.md) |
| TRIAL-011 | Given `PUT /admin/clinics/{id}` with an extra `isTrial` opposite to the stored value, on an ordinary and on a trial clinic, then the answer is the one without it and the stored value is unchanged | P0 | api | [platform-admin tech](../../features/platform-admin/tech.md) |
| TRIAL-012 | Given every route of the API, then no body, query or route parameter has a member named `isTrial` in any letter case (read from the route and model metadata, so a new route is covered) | P1 | api | [platform-admin tech](../../features/platform-admin/tech.md) |
| TRIAL-013 | Given an ordinary clinic, then no answer that carries a context (`/auth/otp/verify`, `/auth/refresh`, `/auth/contexts`, the context switch, `/me`) has an `isTrial` key: absent, not false | P0 | api | [auth tech § API](../../features/auth/tech.md#api) |
| TRIAL-014 | Given an ordinary clinic, the template and the platform, then each context object has exactly the keys it had: `type`, `clinicId`, `clinicName`, `isTemplate` (also when false), `roles`; the platform's `type` alone | P0 | api | [auth tech § API](../../features/auth/tech.md#api) |
| TRIAL-015 | Given the owner of a trial clinic, then its context in those five answers also holds `isTrial: true`, with every other key as for an ordinary clinic | P1 | api | [auth tech § API](../../features/auth/tech.md#api) |
| TRIAL-016 | Given staff of a trial clinic and an ordinary one, when `GET /auth/contexts`, then both are listed by name in the usual order, `isTrial` only on the trial one | P1 | api | [auth tech § API](../../features/auth/tech.md#api) |
| TRIAL-017 | Given a trial and an ordinary clinic, when the super admin reads the clinics list and each clinic's page (`GET /admin/clinics`, `/{id}`, `/{id}/roles`, `/{id}/staff`), then both answers have the same keys, the two rows of the list differ only in id, name and creation time, and no key or text says which one is the trial clinic (its roles are others: ACT-020) | P0 | api | [platform-admin tech](../../features/platform-admin/tech.md) |
| TRIAL-018 | Given a context with `isTrial: true`, when the clinic picker shows it, then it looks exactly as an ordinary clinic's, in Arabic and English | P1 | ui | [auth tech § API](../../features/auth/tech.md#api) |
| TRIAL-019 | Given a trial and an ordinary clinic, when the access check reads the clinic, from the database and from the cache, then it carries the mark: true for the trial one, false for the other | P1 | api | [access tech](../../features/access/tech.md) |

## Works as an ordinary clinic

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TRIAL-020 | Given a trial clinic T and an ordinary clinic A with own drugs and protocols, when T's owner lists, reads, changes and deletes by A's ids, then nothing of A is listed and each id answers 404 as a missing one | P0 | api | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |
| TRIAL-021 | Given the same, the other way: A's owner on T's ids | P0 | api | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |
| TRIAL-022 | Given two trial clinics, then neither sees the other's drugs and protocols (the mark is no shared space) | P0 | api | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |
| TRIAL-023 | Given a trial clinic, then the 11 older permissions work there as in any: its Owner has them and may delete a drug and a protocol; a role with the 9 without `drugs.delete` and `protocols.delete` may change a drug, and its delete answers 403 `forbidden` | P0 | api | [access tech](../../features/access/tech.md) |
| TRIAL-024 | Given a trial clinic, then its staff see the active shared drugs, read only (`PUT`/`DELETE` → 409 `sharedDrugReadOnly`) | P1 | api | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |
| TRIAL-025 | Given a trial clinic suspended or soft deleted while its staff work, then their next request is refused with the same status and code as in an ordinary clinic | P0 | api | [access tech](../../features/access/tech.md) |
| TRIAL-026 | Given the last active owner of a trial clinic, when the admin deactivates or removes them, then it is refused as in an ordinary clinic | P1 | api | [platform-admin tech](../../features/platform-admin/tech.md) |
| TRIAL-027 | Given the owner of a trial clinic and of an ordinary one, when they log in to the trial one, prescribe its drug and switch, then each step works as in any clinic and nothing of the trial clinic shows in the ordinary one | P0 | e2e | [clinic-scoping tech § Data model](../../features/clinic-scoping/tech.md#data-model) |

## Development seed

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TRIAL-030 | Given a Development start on a fresh database with the shared catalog loaded, then exactly two trial clinics exist, "Trial 1" and "Trial 2", active, not the template; every other clinic is ordinary | P1 | api | [platform-admin tech § Dev seed](../../features/platform-admin/tech.md#dev-seed) |
| TRIAL-031 | Given the same, then the development owner is Owner and the development assistant is Assistant in both | P1 | api | [platform-admin tech § Dev seed](../../features/platform-admin/tech.md#dev-seed) |
| TRIAL-032 | Given a second start on that database, then nothing is added or changed | P1 | api | [platform-admin tech § Dev seed](../../features/platform-admin/tech.md#dev-seed) |
| TRIAL-033 | Given a Development start on a database that already has a clinic, then nothing is added: no clinic, user, staff, role, drug or protocol, in the template neither | P0 | api | [platform-admin tech § Dev seed](../../features/platform-admin/tech.md#dev-seed) |
| TRIAL-034 | Given a start outside Development on an empty database, then no trial clinic is made | P0 | api | [platform-admin tech § Dev seed](../../features/platform-admin/tech.md#dev-seed) |
| TRIAL-035 | Given a Development start before the shared catalog is loaded, then no trial clinic is made, and the start after loading makes both (as CAT-230 for the demo clinics) | P2 | api | [platform-admin tech § Dev seed](../../features/platform-admin/tech.md#dev-seed) |
| TRIAL-036 | Given the seeded "Trial 1" and "Trial 2", then each has the template's two own drugs and its protocol with both lines, as any new clinic | P1 | api | [platform-admin tech § Dev seed](../../features/platform-admin/tech.md#dev-seed) |
| TRIAL-037 | Given a Development start whose seed fails at its last clinic, then nothing of it stays, neither the clinics before it nor the template's sample, and the next start seeds everything | P1 | api | [platform-admin tech § Dev seed](../../features/platform-admin/tech.md#dev-seed) |

## Migration `AddCoreFoundation`

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TRIAL-040 | Given a database at the migration before it, with the template, active, suspended and soft deleted clinics, staff, drugs and protocols, when it is applied, then every clinic has `IsTrial` false, the new tables are there, and no other column of any table changes | P0 | api | [tech overview § Migrations](../../tech/overview.md#migrations) |
| TRIAL-041 | Given it applied, with an ordinary and a trial clinic, when migrated down, then the column, the check constraint and the new tables are gone and all other data is intact | P1 | api | [tech overview § Migrations](../../tech/overview.md#migrations) |
| TRIAL-042 | Given it migrated down, when applied again, then the column (required, default false), the constraint and the new tables are back, every clinic is ordinary and all other data is intact | P1 | api | [tech overview § Migrations](../../tech/overview.md#migrations) |
