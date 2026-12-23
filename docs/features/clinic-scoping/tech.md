# Clinic scoping: technical

## Summary
M1.1 (Foundations) of the [multi-clinic platform](../../design/platform-hld.md). Adds the
`Clinics` table and makes the catalog (drugs, protocols, protocol items) belong to a clinic. Isolation is
automatic: an EF Core global query filter limits every query to the request's clinic, and a
`SaveChanges` interceptor stamps new rows with that clinic and fills UTC timestamps. The request's
clinic comes from the token's `clinic_id` (M1.2; the temporary middleware of M1.1 is gone). API
contracts are unchanged.

## Data model
**Clinics** (`ClinicHub.Domain/Platform/Clinic.cs`, Platform module)

| Column | Type | Rules |
|---|---|---|
| Id | int PK, identity | |
| Name | varchar(256) | required |
| Status | varchar(20) | `active` / `suspended` (`ClinicStatus`): suspended clinics are left out of the login contexts, a switch to one answers 403 `clinicSuspended`, and every clinic request is refused with 403 `clinicSuspended` (per-request check since M1.3; admin suspend since M1.5, effective from the next request) |
| IsTemplate | boolean | only one template: partial unique index `WHERE "IsTemplate"` |
| IsTrial | boolean, default false | a trial clinic. Set when the clinic is inserted, never changed after (`init` property; EF throws when a changed value is saved, `AfterSaveBehavior = Throw`); the template can't be one (check constraint `CK_Clinics_TemplateNotTrial`). No endpoint or command accepts it; read in `ClinicAccess` ([access](../access/tech.md)) and in the context answer ([login](../auth/tech.md#api)). A trial clinic behaves like any other |
| DeletedAt | timestamptz null | *(M1.5.1)* set = soft deleted: hidden everywhere, nobody can enter it (`noAccess`); no EF query filter, checked explicitly ([platform admin](../platform-admin/tech.md#data-model)) |
| CreatedAt, UpdatedAt | timestamptz | UTC |

**Catalog changes**

| Table | Change |
|---|---|
| Drugs | + `ClinicId` (FK → `Clinics`, restrict), index `(ClinicId, Name)`, unique `(Id, ClinicId)`, timestamps |
| Protocols | + `ClinicId` (FK, restrict), index `(ClinicId, Name)`, unique `(Id, ClinicId)`, timestamps |
| ProtocolItems | + `ClinicId` (FK, restrict), timestamps; FKs to its protocol and drug are **composite**: `(ProtocolId, ClinicId)` → `Protocols(Id, ClinicId)` and `(DrugId, ClinicId)` → `Drugs(Id, ClinicId)` (both cascade) |

The composite FKs make the database itself reject an item whose protocol or drug is in another
clinic (the unique `(Id, ClinicId)` alternate keys exist only as their targets).
*(M1.7b)* `Drugs.ClinicId` became nullable (null = shared), the drug FK of `ProtocolItems` is simple (`DrugId` →
`Drugs.Id`, cascade) and `AK_Drugs_Id_ClinicId` is gone: a line on another clinic's drug is refused by the protocol
handlers (`drugNotFound`) and a drug changing owner by the save interceptor ([shared catalog](../shared-catalog/tech.md)).

Owned `Dosing`, cascades and "one drug per protocol per eye" are unchanged. Migration: the single
PostgreSQL `Initial` was regenerated (nothing in production; dev DBs reset with
`docker compose down -v && docker compose up -d`).

## API
No new endpoints, no contract changes. Behavior inside a clinic:

| Case | Result |
|---|---|
| List drugs / protocols | only the current clinic's rows |
| GET/PUT/DELETE another clinic's drug or protocol | 404 |
| Protocol items with another clinic's drug | 400 `drugNotFound` |
| `GET /drugs/{id}/protocols` for another clinic's drug | `[]` |

## Backend
- `IClinicOwned` (`ClinicId`), `IHasTimestamps` (`CreatedAt`, `UpdatedAt`) in `ClinicHub.Domain/Common`;
  `IClinicContext` (`int? ClinicId`, scoped) in `ClinicHub.Application/Common/Abstractions`. `ClinicContext`
  is the settable implementation, registered scoped (`AddApplication`) and exposed as `IClinicContext`.
- `AppDbContext` (`ClinicHub.Infrastructure/Database`) takes `IClinicContext` and exposes `ClinicId`. For
  every non-owned entity type implementing `IClinicOwned` it adds the FK to `Clinics` (restrict) and the filter
  `ClinicId != null && e.ClinicId == ClinicId`: **fails closed**, no clinic = no rows.
  `IgnoreQueryFilters()` is reserved for Platform code, the Access module's read-only membership queries and
  cache loads by id, and the read-only lookup of a failed upload's cleanup ([attachments](../attachments/tech.md)).
- `ClinicAndTimestampsInterceptor` (`ClinicHub.Infrastructure/Database`; one singleton, added in
  `AddInfrastructure`), before every save:
  - `IClinicOwned` (added, modified or deleted): no clinic in context → `InvalidOperationException`.
    New rows with `ClinicId == 0` get the context's clinic; a row whose `ClinicId` differs from the
    context, or was loaded from another clinic (original `ClinicId`), throws. So Platform code that works on a clinic's rows must set `ClinicContext` first.
  - *(M1.7b)* `IClinicOrShared` (`ClinicId` null = a platform row: `Drug`, a shared drug of the platform catalog,
    [shared catalog](../shared-catalog/tech.md); `Attachment`, a platform file, [attachments](../attachments/tech.md)), the
    table of design M1.7 D2 (the last row is `Drug`'s only; "drug" reads "row" for an attachment):

    | Row | Clinic in context | No clinic |
    |---|---|---|
    | added, `ClinicId` 0/null | stamped with the clinic (an own drug) | stays shared only inside `UseSharedCatalog()`, else throws |
    | added/modified/deleted, own row | as `IClinicOwned` (same clinic only) | throws |
    | modified, shared row | throws (read-only in a clinic) | only inside `UseSharedCatalog()` |
    | deleted, shared row | throws | throws, even inside `UseSharedCatalog()` (withdrawn, never deleted) |
    | `ClinicId` changed (original ≠ current: shared ↔ own, clinic → clinic) | throws | throws |
    | `Drug` added or modified: shared with any `DefaultDosing` column set, or own with `IsWithdrawn` | throws | throws |

    A drug whose only change is its owned `DefaultDosing` counts as modified (same owner lookup as the timestamps).
  - *(M1.7b)* Search columns (design M1.7 D7): every column declared with `HasSearchName(source)` /
    `HasSearchOther()` (`SearchNameConfiguration`, model annotation `ClinicHub:SearchSource` = its source properties)
    is set on an added row, and on a modified row only when one of its source properties is modified:
    `SearchName` = `SearchText.Fold(source)` (`Drugs`, `Protocols`, `Clinics` from `Name`; `Staff` from `FullName`),
    `SearchOther` = `SearchText.OtherText(NameAr, ActiveIngredients)` (`Drugs`). Otherwise the column is never
    written (not even from a whole row attached with `Update`). Searches fold the term with the same `SearchText`
    (`Term`, `OtherTerm`) and compare with `Contains`/`StartsWith` on `EF.Property(…, SearchText.Column)`: no
    database-specific SQL. Writes that skip the interceptor (`ExecuteUpdate`, raw SQL) leave the column stale (`''` for
    a raw insert): no `ExecuteUpdate` sets a searched text (architecture test).
  - `IHasTimestamps`: added → `CreatedAt = UpdatedAt = DateTime.UtcNow`; modified → `UpdatedAt`
    only (`CreatedAt` is never overwritten). A change to an owned value (e.g. only a drug's
    `DefaultDosing`) counts as a change to its owner (owners found with one key lookup, so bulk
    saves stay linear).
- `UpdateProtocolCommandHandler` marks the protocol's `UpdatedAt` modified (`IAppDbContext.Touch`), so
  replacing only the lines also moves the protocol's `UpdatedAt`.
- Handlers use `FirstOrDefaultAsync(x => x.Id == id)` instead of `FindAsync` (which can return
  a tracked entity without going through the filter).
- *(Replaced in M1.2 by the token's `clinic_id`, see [login](../auth/tech.md); kept for history.)*
  **Temporary** `Features/Platform/TemporaryClinicMiddleware` (after CORS, before controllers):
  sets the context to the first active non-template clinic (looked up once per process: restart
  the API after resetting the DB). In Development only, header `X-Dev-Clinic-Id: <id>` overrides
  it; an id that is not a clinic (or not a number) → 400 ProblemDetails. The template clinic is
  accepted. M1.2 deletes it and fills the
  context from the token's `clinic_id`.
- `StartupSeeder` (`ClinicHub.Infrastructure/Platform` since M1.4 part 3: the dev seed needs its own
  transaction and `ChangeTracker.Clear()`; resolved through Application's `IStartupSeeder`), run on every startup after migrations (idempotent):
  - ensures the template clinic ("Template clinic", `IsTemplate`) exists;
  - Development, no non-template clinic yet: fills the template (2 eye drops + protocol "After cataract
    surgery"), then creates "Demo clinic" and "Second demo clinic" through `CreateClinicCommand`, so both
    start with a copy of the template (since M1.5.2, [platform admin](../platform-admin/tech.md#dev-seed));
    "Demo clinic" also gets 10,000 "Drug number N". It enters each clinic with `IClinicScope.Use(clinicId)`
    while inserting its rows. The dev seed runs in one transaction, so a crash can't leave a half-seeded DB
    that later starts would skip. Then two trial clinics (`IsTrial`), "Trial 1" and "Trial 2", through
    `IClinicProvisioner` ([platform admin](../platform-admin/tech.md#dev-seed)).

- *(M1.7b)* `IClinicContext.WritingSharedCatalog` (read by the interceptor through
  `AppDbContext.IsWritingSharedCatalog`) is true only inside `IClinicScope.UseSharedCatalog()`: it sets the flag for a
  block and restores the previous value on dispose (nestable: open until the outermost block is disposed); it throws
  when a clinic is in context, and `Use(clinicId)` / `EnterAsync` throw inside it (a request never mixes a clinic with
  shared-catalog writing). The admin shared-drug handlers (`Features/Platform/SharedDrugs`) call it, and so will a feature's
  handler that writes platform files; the attachment service never opens it itself, and throws without it when there is no clinic.
  It keeps its name: renaming would touch shipped handlers, tests and docs for no behavior.
- *(M1.7b)* Query filter of `IClinicOrShared` (`AppDbContext.ConfigureClinicOrShared`, FK to `Clinics` restrict,
  nullable): `x.ClinicId == null || (ClinicId != null && x.ClinicId == ClinicId)`: a clinic sees the shared drugs and
  its own; a platform request (no clinic) sees only the shared drugs.
- Since M1.2 the request's clinic comes from the token's `clinic_id`: `UseClinicFromToken()` in the Api's
  `Features/Identity/IdentitySetup` (reads `ICurrentUser`, whose interface is in `Application/Common/Abstractions`).
  Only exception (M1.5.3): the super admin's per-clinic admin routes (`/admin/clinics/{clinicId}/roles…`, `/staff…`),
  where the admin clinic filter enters the route's clinic (`IClinicScope.EnterAsync`; a platform token carries none);
  the use cases then run under the same filter and interceptor ([platform admin](../platform-admin/tech.md#roles-and-staff-m153)).

## Frontend
Catalog calls never send a clinic: it comes from the token. The SPA picks the clinic at login / switch
(`POST /auth/context`, see [login](../auth/tech.md)) and keeps the prescription per clinic
(`prescription.lines.<clinicId>`).

## Edge cases & limitations
- Fresh Production DB: only the template exists; nobody but the super admin can sign in until the super admin
  creates a clinic in `/admin`.
- Suspension is enforced per request by the permission check (M1.3; [access](../access/tech.md)), not only at
  login and switch. *(History: in M1.1 `Status` only picked the default clinic and the dev header accepted suspended
  clinics; in M1.2 open access tokens stayed valid ≤ 15 min after a suspension.)*
- A protocol PUT always moves the protocol's `UpdatedAt` (even with no change), and its lines are
  re-inserted, so a line's `CreatedAt` is the last protocol save. A drug PUT with an identical
  non-null dosing also moves `UpdatedAt` (the dosing is replaced). Deleting a drug removes its
  lines (DB cascade) without moving those protocols' `UpdatedAt`.
- The prescription in `localStorage` is not per clinic yet (planned with login). *(Done in M1.2:
  `prescription.lines.<clinicId>`.)*

## Testing notes
Automated since M1.6 ([testing README](../../testing/README.md)): catalog area
[ISO](../../testing/test-catalog.md#iso--clinic-isolation) (catalog routes across clinics, the clinic from the token
only, the template clinic, the database guards, timestamps); a change here adds or fixes its cases and tests.

| Level | Tests |
|---|---|
| api | `tests/ClinicHub.IntegrationTests/Isolation/` (two clinics side by side; raw SQL only for the "changed outside the app" and database-guard cases) (`./test.ps1 -Area isolation`) |
| ui | `ClinicHub.Web/src/app/App.clinicLost.test.tsx` |
| e2e | `ClinicHub.Web/e2e/isolation/clinics.spec.ts`, `e2e/auth/picker.spec.ts` |

Mutation: `ClinicAndTimestampsInterceptor.cs` is one of the 6 critical files (85% on its own, scored by the
`isolation` tests: [testing README § Mutation testing](../../testing/README.md#mutation-testing)).
