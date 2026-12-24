# Access (roles and permissions): technical

## Summary
M1.3 (Access) of the [multi-clinic platform](../../design/platform-hld.md). Every catalog action
is checked against the caller's permissions, on the API and in the SPA. Roles belong to one clinic;
a staff member can have several and gets the union of their permissions. The **Owner** role has every
permission implicitly. Permissions are fixed in code (one per action) and are **never in the access
token**: the API reads them per request from a cache (HybridCache), and the SPA reads them from `/me`.
The same per-request check makes sure the staff member and the clinic are still active, which closes
M1.2's "token valid ≤ 15 min after deactivation/suspension" gap (bounded now by the cache, see below).
Roles came only from seeding in this step; since M1.5.3 the super admin manages each clinic's roles and staff
through the admin API ([platform admin](../platform-admin/tech.md#roles-and-staff-m153)), and since M1.5.5 from the
clinic page's Roles and Staff tabs ([screens](../platform-admin/tech.md#roles-and-staff-screens-m155)); clinics can't
manage their own yet (`roles.*` / `staff.*` keys come with clinic-side screens, M1.5 design D8).

## How to…

**Gate a new endpoint**: put `[HasPermission(Permissions.X.Y)]` on the action (it implies the
clinic-context policy; several attributes = all required). Checks inside use cases come with the
`AuthorizationBehavior` (architecture § 7, option B); until then a handler can read
`IPermissionService.GetAsync()` and return `CommonErrors.Forbidden`.

**Add a permission**: one constant in the `Permissions` class (`Application/Common/Access/Permissions.<Module>.cs`,
one file per module), with `[MedicalContent(true/false)]` (does it read what a doctor wrote about a patient? there is no default: the catalog refuses a key
that doesn't say, so the app doesn't start), `[Requires(...)]` for the permissions it needs, `[Reveals(...)]` when whoever gives it must be warned (money, staff, the data
download), and its feature in `[PartOf(...)]` on the class or the key. Give it a word: `PermissionWords` and its copy `features/access/contract/permissionWords.ts` (a sold
feature's keys stand in a group under the feature's own name). A new
resource is a nested class with `[PermissionModule("<module>")]` named after the resource (`Drugs` holds
only `drugs.*`) and listed in `Permissions.Resources` (`Permissions.cs`), the order of the API and the role editor: the catalog refuses to start otherwise. Then the same key in `ClinicHub.Web/src/features/access/permissions.<module>.ts` (a new file is joined in `permissions.ts`), and its label
under `permissions.<resource>.<action>` in `locales/en/access.ts` and `locales/ar/access.ts`. Decide whether the default roles get it
(an ordinary clinic's: `ClinicPermissions` and `DefaultRoles.Templates`; a trial clinic's: the words of `PermissionWords`; its Owner gets every key). A new resource also
needs `permissionResources.<resource>`, and a new module `permissionModules.<module>` (in the same two files;
otherwise the role editor shows the raw name).

**Declare a sold feature**: `services.AddSoldFeature<TNumbers>("<module>", declaration)` in `AddApplication`: [Sold features](#sold-features).

**Gate a button**: change its name: `Button` → `PermissionButton` (also `PermissionIconButton`,
`PermissionMenuItem`, `PermissionFab`) and add `permission` / `anyOf` / `allOf`; `whenDenied="disable"`
shows it disabled with a "You don't have permission" tooltip (default: hidden). Any other component:
`withPermission(Component)`; anything else (links, sections): `<Can permission=… fallback?>`; logic:
`const {can} = usePermissions()`.

**Gate a page**: give its entry in `CLINIC_ROUTES` (`app/App.tsx`) a `permission` (or `anyOf`/`allOf`),
and its `NAV_ITEMS` entry (`app/navigation.tsx`) the permission that opens it. Pass
`{enabled: can(…)}` to query hooks for data the page may not be allowed to load.

## Data model
Migration **`AddRoles`** (on top of `Initial`; adds tables only). Existing staff get **no** roles from
it (so no permissions): fine while dev DBs are reset, but before the first deployment with real data a
data step must give each clinic its default roles and each existing staff member the Owner role.

**Roles** (`ClinicHub.Domain/Access/Role.cs`, `IClinicOwned`)

| Column | Type | Rules |
|---|---|---|
| Id | int PK | |
| ClinicId | int | FK → Clinics, restrict; clinic query filter |
| Name | varchar(100) | required; **unique `(ClinicId, Name)`** |
| IsOwner | boolean | every permission, no `RolePermissions` rows; **one per clinic** (partial unique `IX_Roles_ClinicId_Owner` `(ClinicId) WHERE "IsOwner"`) |
| Like | varchar(50), null | which ready job it is like: `owner`, `manager`, `doctor`, `secretary`, `assistant` (`RoleLikeness`); null = none. Set when the role is made: each ready role of a trial clinic, only the Owner in an ordinary one. A role someone makes has none, and a new name or other permissions leave it. In no answer |
| CreatedAt, UpdatedAt | timestamptz | |
| | | unique `(Id, ClinicId)` (target of the staff-role FK) |

**RolePermissions** (`RolePermission`): `RoleId` (FK → Roles, cascade) + `Permission` varchar(100);
PK `(RoleId, Permission)`. No `DbSet` (neither on `AppDbContext` nor on `IAppDbContext`) and no clinic
column: it is only reached through its (filtered) role. Keys no longer in the catalog are ignored when
reading.

**StaffRoles** (`StaffRole`, `IClinicOwned`): `StaffId`, `RoleId`, `ClinicId`; PK `(StaffId, RoleId)`.
Composite FKs `(StaffId, ClinicId)` → `Staff(Id, ClinicId)` and `(RoleId, ClinicId)` → `Roles(Id, ClinicId)`
(both cascade), so the database rejects a role of another clinic (same pattern as `ProtocolItems`).
Like every clinic-owned table it also has the FK `ClinicId` → `Clinics` (restrict) and its index.
`Staff` gets the unique `(Id, ClinicId)` they target (and, M1.6.1, the `SearchName` column for the staff search,
filled by the save interceptor from `FullName` since M1.7b: [platform admin](../platform-admin/tech.md#roles-and-staff-m153)).
Permission keys are unchanged by M1.7b: the shared drugs and categories are read with `drugs.list` / `drugs.details`
and written only by the super admin (`PlatformAdmin` policy).

`Staff.FirstEnteredAt` (timestamptz, null = not yet): the first token issued for the member in this clinic, in every clinic. Those who were there before the column count as
having entered (`FirstEnteredAt = CreatedAt`). Written past the timestamps (`UpdatedAt` stays), and in no answer.

`Staff.StoppedAt` (timestamptz, null = active, or stopped before the column was there): set by `UpdateStaff` when a member goes from active to stopped, cleared when they are started again, left alone by every other save. In no answer; only the
download has it (`staff.csv`, `stoppedAt` beside `addedAt`), empty where it isn't known, never `UpdatedAt` in its place.

The join tables have no timestamps (only `Roles` does).

`ClinicAndTimestampsInterceptor` now also treats an EF **temporary** `ClinicId` on a new row as unset
(a new staff row and its new staff role share the key value through the composite FK), and sets it
through the change tracker so it propagates.

## API

| Method | Route | Auth | Response |
|---|---|---|---|
| GET | `/permissions` | any access token | `[{ key, module, resource, action, requires[] }]` (catalog order; `requires` = the direct requirements only, as declared; `module` since M1.4, for the role editor's sections; labels are translated in the SPA) |
| GET | `/me` | access token | `permissions`: the expanded keys in a clinic context (Owner/template = all keys), `[]` on the platform or without a context |

`Context.roles` (login, refresh, switch, `/auth/contexts`) now lists the user's role names in each
clinic (Owner first, then by name; `[]` in the template clinic).

Catalog permissions (HLD 8.2):

| Endpoint | Permission |
|---|---|
| `GET /drugs` | `drugs.list` |
| `GET /drugs/{id}`, `GET /drugs/{id}/protocols` | `drugs.details` |
| `POST /drugs` / `PUT /drugs/{id}` / `DELETE /drugs/{id}` | `drugs.create` / `drugs.update` / `drugs.delete` |
| `GET /protocols` | `protocols.list` |
| `GET /protocols/{id}` | `protocols.details` |
| `POST /protocols` / `PUT /protocols/{id}` / `DELETE /protocols/{id}` | `protocols.create` / `protocols.update` / `protocols.delete` |

403 codes on every clinic request: `forbidden` (missing permission, or not a clinic token),
`noAccess` (staff row gone or inactive, the clinic **deleted** (M1.5.1), or a staff-less token that is not the
super admin's template context), `clinicSuspended`. When several apply the most specific wins (`clinicSuspended` > `noAccess` > `forbidden`), except a deleted clinic:
always `noAccess` (even when it is also suspended).

## Backend

Rules and use cases in `ClinicHub.Application/Features/Access`: `AccessErrors` at the root, `IPermissionService` and `PermissionSet` in `Contract` (`Permissions` and its two attributes are in `Common/Access`, open to every module),
then `Authorization/` (catalog, permission set and service, cache interface, `Queries/GetPermissions`), `Roles/`
(`DefaultRoles`; since M1.5.3 also the role use cases, `RoleDto`, `RoleErrors`, `RoleRules`) and `StaffMembers/`
(memberships; since M1.5.3 also the staff use cases, `StaffMemberDto`, `StaffErrors`, `StaffRules`). Their admin
controllers are in `ClinicHub.Api/Features/Platform` (the use cases never take a clinic id: the admin clinic filter
sets the current clinic, so clinic-side endpoints can later send the same commands). The cache is in `ClinicHub.Infrastructure/Access`, the
endpoint checks in `ClinicHub.Api/Features/Access`.

| Piece | Layer | Role |
|---|---|---|
| `Permissions` | Application | `public static partial class` in `Common/Access`, one file per module, `Permissions.<Module>.cs` (catalog: `Drugs`, `Protocols`; prescription: `Prescriptions`). Nested constants (`Permissions.Drugs.Create = "drugs.create"`); `[Requires(...)]` on a constant lists what it needs; `[PermissionModule("<module>")]` on every resource class (`catalog` for `Drugs`/`Protocols`, `prescription` for `Prescriptions`). `Permissions.cs` holds `Resources`, the resource classes in catalog order. The single source of truth |
| `PermissionCatalog` | Application | `All` (`PermissionDefinition(Key, Module, Resource, Action, Requires)`), built once by reflection from `Permissions`, resources in the order of `Permissions.Resources` and each one's keys in declaration order, and validated (every resource class listed once, format `resource.action`, unique, requirements known, every resource class has a module, every key's prefix matches its class; and `Complete`: every key says whether it reads medical content). `Feature`, `ReadsMedicalContent` and `Reveals` aren't in the API's answer. Built in `AddApplication`, so a bad declaration stops the app at startup. `IsKnown`, `Keys`, `ByResource()`, `WithRequirements(keys)` (transitive closure: `PermissionSet.Of` when reading, `RoleRules.SetPermissions` when a role is saved) |
| `ClinicPermissions` / `IClinicPermissionList` | Application | "Every permission" of a clinic. An ordinary clinic has the 11 written there **by name**, so a newly registered permission reaches nobody: not the Owner, the ready roles, the super admin in the template clinic, `GET /permissions`, or a role (a key outside the list is `unknownPermission`, and one stored in a row is ignored). A trial clinic has every registered one. `IClinicPermissionList` answers for the current clinic |
| `DefaultRoles` | Application | Names and permissions only. `Templates`, an ordinary clinic's: Owner (`IsOwner`), Doctor (the 11 of an ordinary clinic), Assistant (the 11 but `drugs.delete`, `protocols.delete`). `TrialTemplates`, a trial clinic's: Owner, Manager, Doctor, Secretary, Assistant, each but the Owner with the keys of the base words `PermissionWords` suggests for it ([foundation](../foundation/tech.md#features-permissions-words)); a sold feature's words are suggested to roles too and given to none. `Of(isTrial)` picks one. `IReadyRoles` (below) makes them; clinic provisioning's `DefaultRolesSeeder` asks it, so every new clinic, the dev ones included, gets them |
| `IActCheck` / `ActCheck`, `IOpenFeatures` | Application | May the caller do an act: the clinic, the account, the release, the feature, the permission ([foundation](../foundation/tech.md#acts)). It asks `IPermissionService` for the first two and the last. For the application's own work (`ISystemCaller`) the first two are the clinic alone, and the act itself answers instead of the permissions |
| `IRunningAct`, `IRunningActs` / `RunningActs` | Application | Scoped: the limit of the act that runs, for its handler, and the check that the handler asked for it and left an access line ([foundation](../foundation/tech.md#acts)) |
| `IActiveStaff` / `ActiveStaff` | Application (`Contract` / `StaffMembers`) | The current clinic's active staff members (`StaffName`), or with those who were stopped, marked. In the order of `NameOrder` (`Common/Text`), the one rule for every new list of people: the Arabic names first, then the others, each in its alphabet whatever the letter's shape («إبراهيم»، «أحمد»، «آدم»), then by id; not the database's order, which depends on how it was made |
| `IAccessCache` / `AccessCache` | Application / Infrastructure | Singleton. The only code that knows cache keys, tags and the library (below) |
| `IPermissionService` / `PermissionService` | Application | Scoped, computed once per request. `CheckClinicAccessAsync()` (null or the `Error`: `AccessErrors.NoAccess`, `AccessErrors.ClinicSuspended`, `CommonErrors.Forbidden`), `GetAsync()` → `PermissionSet` |
| `PermissionSet` | Application | `Has`, `HasAll`, `HasAny`, `IsAll`, `Keys` (expanded), `ToList()` (catalog order). `Of(keys)` adds the requirements (`WithRequirements`): a role with `drugs.update` but not `drugs.details` still gets both, so the UI never offers an action whose data it can't load. `IsAll` is true only for `PermissionSet.All` and `AllInTrial` (the Owner, or the super admin in the template): a role set holding every key is still not "all" (`IsAll` false, same keys). `HasAll()` with no key is true, `HasAny()` with no key false |
| `IMembershipService` / `MembershipService` | Application | Scoped. A user's memberships across clinics (used by Identity; see [login](../auth/tech.md#backend)) |
| `GetPermissionsQuery` | Application | `GET /api/v1/permissions` (`PermissionsController` in the Api) |
| `HasPermissionAttribute` | Api | `AuthorizeAttribute` + `IAuthorizationRequirementData` (.NET 8+, no policy provider): sets `Policy = ClinicContext` and adds a `PermissionRequirement`. Unknown keys throw when the endpoints are built (first request). Authorization runs before model binding and validation, so a forbidden request answers 403 whatever its body (empty, invalid or not even JSON) |
| `PermissionHandler` | Api | Succeeds when `IPermissionService.GetAsync()` has the key; else fails with an `AccessFailureReason(CommonErrors.Forbidden)` |
| `ClinicAccessRequirement` + `ClinicAccessHandler` | Api | Part of the `ClinicContext` policy (`IdentitySetup`), so **every** clinic request checks that staff and clinic are active, permission-gated or not; fails with an `AccessFailureReason` carrying `CheckClinicAccessAsync()`'s `Error` |
| `PlatformAdminRequirement` + `PlatformAdminHandler` | Api | Part of the `PlatformAdmin` policy (M1.5.1, every `/admin/*` endpoint, `PlatformAdminHandler.cs`): a platform token whose user is still a super admin per `IAccessCache.GetUserAsync`, else an `AccessFailureReason(CommonErrors.Forbidden)` (403 `forbidden`) |
| `AccessAuthorizationResultHandler` | Api | `IAuthorizationMiddlewareResultHandler` (`AccessDenied.cs`): a denied request answers 403 ProblemDetails (`ApiProblemFactory`) with the most specific `Error` of its `AccessFailureReason`s; otherwise the default (JwtBearer's 403 `forbidden`, or 401 `unauthorized`) |
| `AccessSetup.AddAccessModule()` | Api | DI for the authorization handlers and the result handler (the services are registered by `AddApplication`, the cache by `AddInfrastructure`) |

`PermissionService` rules, from the token's `clinic_id`, `staff_id` and `sub`:
- not a clinic token → no permissions (`forbidden`);
- no `staff_id` → the super admin's template context: allowed with **all** permissions only if the
  cached user is a super admin and the cached clinic is the template, else `noAccess`;
- (template context: a suspended template → `clinicSuspended`)
- (template context: the clinic deleted → `noAccess`, before the status; the template can't be deleted)
- staff entry missing (or its user/clinic don't match the token) → `noAccess`; clinic **deleted** →
  `noAccess` whatever its status (never `clinicSuspended`, which would reveal it); clinic not active →
  `clinicSuspended` (checked before the active flag: the more specific reason); staff inactive →
  `noAccess`; any Owner role → all; else the union of each role's cached permissions (read in
  parallel), merged in memory.

`GetMeQuery` (`/me`) returns `PermissionSet.ToList()` in a clinic context. Controllers keep
`[Authorize(Policy = AuthPolicies.ClinicContext)]` at class level, so an action added without
`[HasPermission]` is still clinic- and active-checked (but not permission-checked).

### Cache (`AccessCache`)

.NET 9 `HybridCache` (`Microsoft.Extensions.Caching.Hybrid` 9.10.0), registered in `AddInfrastructure`:
in memory now; for several servers, register a distributed cache (e.g. `AddStackExchangeRedisCache`)
and HybridCache uses it as its second level with no code change. Every read is `GetOrCreateAsync`:
a miss runs **one** query (concurrent misses of a key share it, no stampede), in its **own DI scope
and `AppDbContext`** (`IServiceScopeFactory`): the requests waiting on a shared load must not depend on
the first caller's request (and its disposed context) staying alive. Reads bypass the clinic query
filter on purpose (read only, by id), like `MembershipService`. Cached records are sealed and
`[ImmutableObject(true)]`, so the in-memory copy is reused without serialization.

| Method | Key | Tags | Value |
|---|---|---|---|
| `GetStaffAsync(staffId, userId, clinicId)` | `access:staff:{staffId}:{userId}:{clinicId}` | `staff:{staffId}`, `user:{userId}`, `clinic:{clinicId}` | `StaffAccess { StaffId, UserId, ClinicId, FullName, IsActive, ClinicStatus, IsClinicDeleted, IsOwner, RoleIds }` or null |
| `GetRolePermissionsAsync(roleId, clinicId)` | `access:role:{roleId}:{clinicId}` | `role:{roleId}`, `clinic:{clinicId}` | `RoleAccess { RoleId, ClinicId, Permissions }` or null |
| `GetUserAsync(userId)` | `access:user:{userId}` | `user:{userId}` | `UserAccess { UserId, IsSuperAdmin }` (template context, and the `PlatformAdmin` policy) |
| `GetClinicAsync(clinicId)` | `access:clinic:{clinicId}` | `clinic:{clinicId}` | `ClinicAccess { ClinicId, Status, IsTemplate, IsTrial, IsDeleted }` (template context only) |

The user and clinic ids passed with a staff/role id come from the token. They are the entry's tags
(HybridCache takes tags before the value is loaded) **and part of its key** (a deviation from the HLD's
`access:staff:{staffId}`): a token with mismatching ids (only possible with the signing key) gets its
own null entry and can't attach wrong tags to the real one, which a later `InvalidateUser/Clinic`
would then miss.
`GetUserAsync`/`GetClinicAsync` were added beyond the HLD so the template context is verified too.

Lifetimes: `Expiration` **10 min** (safety net if an invalidation is missed), `LocalCacheExpiration`
**30 s** (staleness bound between servers). With the in-memory cache only, the local copy *is* the
cache, so an entry is reloaded at most every **30 s**: a change made directly in the database (psql)
is seen within 30 s even without an invalidation.

**Invalidation** (each one `RemoveByTagAsync`), always **after the commit**: use cases queue it through
`IPostCommitActions.AddAsync` (M1.5.1, [architecture § 3.5](../../design/architecture.md#35-pipeline-behaviors)),
which `TransactionRunner` runs when the command's outermost transaction ends (committed or rolled back; at once
outside a transaction of the runner's own, e.g. inside the seed's). Inside the transaction, a concurrent request could reload the old rows and cache them
for up to 10 min.

| Change | Invalidate | Called by |
|---|---|---|
| staff added, edited (name, roles, active flag) or removed | `InvalidateStaffAsync(staffId)` | `AddStaff`, `UpdateStaff`, `RemoveStaff` (M1.5.3; for an add the id is new: kept for the rule) |
| role edited (permissions or name) | `InvalidateRoleAsync(roleId)` (on every update: names aren't cached, harmless) | `UpdateRole` (M1.5.3); `CreateRole` needs none (new id, no holder) |
| role deleted | `InvalidateClinicAsync(clinicId)` (every entry of the clinic, the role's own included; M1.5 design D3) | `DeleteRole` (M1.5.3; only roles nobody holds can be deleted) |
| clinic suspended, activated or deleted | `InvalidateClinicAsync(clinicId)` (a rename needs none) | `SuspendClinic`, `ActivateClinic` (also when the status was already that), `DeleteClinic` (M1.5.1) |
| user-level change (e.g. super-admin flag) | `InvalidateUserAsync(userId)` | `IdentitySeeder`, for every user whose flag changes (after its own transaction) |
| clinic created (`CreateClinicCommand`, M1.5.2) | none: its clinic, roles and staff ids are new, so no entry exists for them; an existing user who becomes the owner has no user-level change (their contexts are read from the database at login, refresh and switch) | — |
| token issued (login, refresh, switch) | staff — and the user (see below); **not** the roles: role permission edits rely on `InvalidateRoleAsync` | `SessionService.IssueAsync`, post-commit |

`SessionService.IssueAsync` (behind `ISessionService`) queues `InvalidateStaffAsync` for the issued staff **and**
`InvalidateUserAsync` for the user: a refresh can move a user out of a clinic they lost into another
one, and their still-valid older token points at the lost clinic's staff entry, which must be dropped too.
The dev seed calls no invalidation (nothing it seeds is cached yet); `IdentitySeeder` invalidates directly after its own `RunAsync`.

**Deleted clinics** (M1.5.1, `Clinics.DeletedAt`): the staff entry carries `IsClinicDeleted` and the clinic entry
`IsDeleted`; `PermissionService` answers `noAccess` for them before looking at the status. `MembershipService`
skips deleted clinics (so they leave the login contexts, refresh and switch), and its `GetEntryRefusalAsync` (the
login and picker refusal reasons, M1.6.0) leaves them out too: a deleted clinic gives `noAccess` and is never named,
whatever its `Status`.

### Sold features

Everything here is in `Features/Access/SoldFeatures`; the shapes are in `Contract/ISoldFeatures.cs`.

- A module declares its feature with a `FeatureDeclaration`: its sentence (`Is`), how a clinic manages without it (`Without`), the features it needs (`Needs`, empty = none), the keys
  suggested for each ready job (`SuggestedFor`; nothing for any job is refused when the feature has permissions, however it is written), what stops and what stays when it is closed (`Stops`, `Stays`), and the closing sentence (`Closing`), whose numbers its
  `IClosingNumbers` reads. The sentences are keys of the module's own texts.
- `AddSoldFeature` throws at the start of the application and names the module and every gap: a missing sentence, no answer about needs or suggestions, a feature that isn't
  sold or is needed by itself, a suggested key that nobody registered or of another feature, the same feature declared twice. Suggesting nothing at all is refused only when the feature has registered keys.
  `CheckSoldFeatures`, after every registration, refuses a needed feature that nobody declared. The rules are pure: `SoldFeatureRules`.
- `ISoldFeatures.All`: the declarations, in the order of `Feature`. `ClosingAsync`: the closing sentence with this clinic's numbers; numbers that fail make it fail. `SuggestAsync`: for each
  role of the clinic the keys suggested by what it is **like** (`Role.Like`), never by its name; it gives nothing to anyone. Both answer in a trial clinic, are `notReleased`
  elsewhere, and throw for a feature nobody declared.
- Declared today: `StaffAndPermissions` (module `access`): `staff.add`, `staff.changeJob`, `staff.editJobs`, suggested for the Owner and the Manager; numbers `staff` (active) and `jobs`. In a trial
  clinic the Owner alone holds them; an ordinary clinic doesn't have them.

### The staff agreement

What other modules ask of the staff, in `Contract`. The ones called temporary are in `Access/Temporary`, one registration each.

| Contract | Answers now |
|---|---|
| `IPinConfirmation` | Temporary, there is no PIN: `CheckAsync(proof, sentence)` accepts the one text `TemporaryPinConfirmation.Proof` (the SPA's `TEMPORARY_PROOF`) in a trial clinic; anything else, and any other clinic: `pinNotConfirmed`. The handler asks before it changes anything |
| `IStaffJoining` | Temporary: sends `AddStaffCommand`, so with the staff page's checks and errors, in the caller's transaction. It checks no permission: the command that calls it declares who may. Already staff here is the answer `AlreadyHere`, not an error. `notReleased` outside a trial clinic. `SeesPatients` isn't kept yet |
| `IReadyRoles` | Makes a new clinic's ready roles in one save and gives the ids of those the owner gets: the Owner's, and the Doctor's when they see patients. Provisioning passes "no" today, and `OwnerSeeder` gives the Owner role alone |
| `IStaffCard` | A place, by module: a button or a line on a staff member's card, with who sees it said at the registration. An item without a name throws when it is made, so its module alone counts as failed |
| `IStaffEntries` | `EnteredAsync` when a token is issued for a staff member (login, refresh, switch), written after that commit (`IAfterCommit`) in one statement that only fills an empty value: it can't fail or hold up a login, two at once keep one moment, and one that is lost is written by the next token. Whether it is there is read with the staff row, so once it is, a login, a refresh and a switch write nothing for it. A super admin has no staff row in the template clinic or the platform, so nothing is written there. `FirstAsync`: null = not yet |
| `IBeganToReadVisits` (inside the module) | "Who began to read visits?", asked after each change of a role's permissions (for its holders) and of a person's roles, when a person is added and when one is started again, in that change's transaction. Temporary: nobody |

At the shared places ([foundation](../foundation/tech.md#places)): `StaffLine` (the number of active members; missing: nobody sees patients), `StaffLeft` (nobody sees patients: blocks the handover; those who
never entered, by name: doesn't), both by `ISeesPatients`; `StaffDownload` (`staff.csv`). They open `/staff`, which has no page yet.

Stopping a member asks no module: what is still open in their name (`IOpenWork`) neither prevents nor delays it.

## Frontend (`src/features/access`)

| Piece | Use |
|---|---|
| `permissions.ts` | `PERMISSIONS.drugs.create`… (joins one file per module, `permissions.<module>.ts`; mirrors the backend `Permissions` class; keep in sync), `Permission` union type, `PermissionRule` (`permission` / `anyOf` / `allOf`, all must hold) |
| `usePermissions()` | `{ can, canAll, canAny, allows(rule), ready, failed, retry }` from `useAuth().me` (a `Set`); re-renders on a context switch (`/me` is cached per context). `ready` = `/me` answered; `failed` = it failed (network/5xx) |
| `components/Can.tsx` | `<Can permission… fallback?>` renders children only when allowed |
| `withPermission.tsx` | `withPermission(Component)` adds the rule props + `whenDenied: "hide" \| "disable"` (default hide); disabled controls get the `access.noPermissionTooltip` tooltip (the shared `TapTooltip`: on hover, and on a touch screen on tap at once, staying ~5 s) on a wrapping `span` (a disabled button has no mouse events), which also takes the ref, so an outer `Tooltip` anchors on it (its own title is then replaced by "no permission") |
| `components/PermissionControls.tsx` | `PermissionButton`, `PermissionIconButton`, `PermissionMenuItem`, `PermissionFab` (MUI). They take no `component` prop: gate link-buttons with `<Can>` |
| `components/RequirePermission.tsx` | Route guard: spinner until `ready`, then the page, its `fallback`, or `NoPermissionPage` ("No permission" + a link to `/`, unless `showHome={false}`); if `/me` failed, `PermissionsLoadError` (load failed + Retry) instead of a false "no permission" |

- `useAuth()` exposes `meReady`, `meFailed`, `meRetrying`, `retryMe` (Retry shows progress: while `/me` loads again
  after a failure, `meFailed` stays true and `meRetrying` is true, so the load error stays with its Retry loading; read
  from the query's error count, since TanStack Query puts a query without data back to `pending` when it refetches);
  `Me.permissions` is the expanded key list.
- Routes: `CLINIC_ROUTES` in `app/App.tsx` (`path`, `page`, permission rule, optional `denied`), each
  wrapped in `RequirePermission`. `/` (prescription) uses `denied: <FirstAllowedPage/>`
  (`app/FirstAllowedPage.tsx`): the first `NAV_ITEMS` page the user may open, or the no-permission page without its home link (`/` would loop). In a trial clinic: the setup page.
- `NAV_ITEMS` moved to `app/navigation.tsx` with a `permission`; the sidebar hides the rest.
- Query hooks take `{enabled}` (`QueryOptions` in `api/types.ts`): `useDrugs`, `useDrugTree` (its `useDrugBucket`s
  run only under an open tree), `useProtocols`, `useProtocolPicker`, `useProtocol`; `DrugTree` / `ProtocolPicker` take
  `enabled`.
- A 403 `noAccess`/`clinicSuspended` (the clinic itself may be lost) never reaches the pages first: the API client
  refreshes the session and either follows it (picker, the only clinic left, or login, with a message;
  [auth](../auth/tech.md), design D7) or, when the clinic is still there (e.g. re-added under a new staff record),
  replays the request once with the new token. `AppProviders` handles the other 403s (`forbidden`, or one that
  persists after the replay): a query toasts the translated reason (one toast id), and any 403 (query or mutation)
  reloads `/me` (`authKeys.allMe`), so stale permissions catch up. Answers about a context already left (lost clinic,
  a switch in another tab) are ignored; the clinic-lost toast replaces the page's own error toast (`toast.dismiss()`).
  Queries retry once and only on network/5xx errors (a 4xx answers the same again).
- Pages:
  - Drugs: Add (`drugs.create`), edit icon (`drugs.update`), delete icon (`drugs.delete`); the Actions
    column is hidden when neither applies. A row opens the editor with `drugs.update`, else a read-only
    **Drug details** dialog with `drugs.details`, else nothing (rows that open are focusable: Enter/Space). The "used in protocols" lookup before
    deleting needs `drugs.details`.
  - Protocols: New protocol (`protocols.create`) and edit icon (`protocols.update`) are links gated with `<Can>`;
    card opens the protocol (`protocols.details`); delete icon (`protocols.delete`); the actions bar is hidden
    when neither applies.
  - Protocol editor: without `protocols.create`/`protocols.update` it is **read only** (title "Protocol", name
    read-only, `DosingLineList readOnly`, no picker, no Cancel/Save). Delete: `protocols.delete`, shown
    disabled with the tooltip to editors who lack it. The drug picker also needs `drugs.list`. Save,
    Cancel and Back go to `/protocols` (every protocol permission requires `protocols.list`, so whoever opens the editor can
    open the list).
  - Prescription: `CatalogPanel` shows the Protocols tab with `protocols.list` and the Drugs tab with
    `drugs.list` (each picker `enabled` only then; the visible one gets the focus); neither → a short message (`access.nothingToPick`;
    unreachable today, since `prescriptions.create` requires `drugs.list`).
- i18n: `access.*` (no-permission page, tooltip, `nothingToPick`), `permissions.<resource>.<action>`,
  `permissionResources.*` and `permissionModules.*` (the role editor's sections), `drugs.details`, `protocols.view`.
- `api.ts` (M1.5.5): `usePermissionCatalog()` reads `GET /permissions` once per context (`staleTime: Infinity`; the query cache is
  cleared on a context switch), for the role editor
  (`features/roles`: grouped by module → resource, a permission's `requires` ticked and locked with it; the same
  closure as `PermissionCatalog.WithRequirements`). A new permission shows there with its label (`permissions.<key>`;
  without one, the key itself) and needs no editor change.

**`src/features/staffing/contract`**: what the modules' screens use of the staff, in the new look.

| Piece | Use |
|---|---|
| `ConfirmWithPin` | The window before an act that needs a PIN: the sentence, "Confirm", "Not now". It answers once each time it is opened: `onConfirm(proof)` or `onCancel` (`useOneAnswer`). The proof is `TEMPORARY_PROOF` and goes with the command |
| `RequestWindow` | What a request opens, for its six kinds: the request's name, and two buttons, "Done" and "Not done". `onAnswer({done, by, at})`: `by` is the signed-in staff member's id from `/me` (null for the platform team), `at` this device's time, until the server keeps the answer. Esc, the close button and a press outside are "Not done" too |
| `StaffCardItems` | The buttons and lines of `IStaffCard`, in the server's order. A module that failed says so and is asked again alone; nobody adds anything: nothing. A module the reader may not see isn't in the answer |
| `neverLocks`, `unlockedScreens` | The list of screens that stay open when nobody touches them. One without a name, or that doesn't say it shows no patient's full name, throws |

A window that goes on to another subject without closing needs its own `key`.

**The role editor of a trial clinic** (`features/roles`): after the six groups each sold feature with permissions is a group under its own name (`features.*`), and its words count in the totals. An
ordinary clinic's editor goes by `GET /permissions` and has none of it.

## Dev seed
`StartupSeeder` (Infrastructure; Development, empty DB): both demo clinics are created with `CreateClinicCommand`
(M1.5.2, [platform admin](../platform-admin/tech.md#dev-seed)), so they get the default roles from provisioning;
"Dev Owner" (`Platform:DevOwnerPhone`) is their owner (Owner in both). Then
`Platform:DevAssistantPhone` (`+201000000003` in `appsettings.Development.json`): staff
"Dev Assistant" with **Assistant** in "Demo clinic" (no deletes) and a custom **Viewer** role in
"Second demo clinic" (`drugs.list`, `drugs.details`, `protocols.list`, `protocols.details`: read only, no
prescription page). The trial clinics "Trial 1" and "Trial 2" have the same owner, and "Dev Assistant" with **Assistant**: there the ready role of a trial clinic, 5 new keys and none of the 11, so none of today's pages.

## Edge cases & limitations
- Cache staleness: with no invalidation (direct DB edits; the admin endpoints invalidate since M1.5.1, roles and
  staff since M1.5.3),
  a change applies within 30 s (in-memory cache), at the latest 10 min with a distributed cache.
  The user's next token refresh applies staff changes (roles given or taken, active flag) and clinic
  status at once, but **not** edits to a role's permissions (those need `InvalidateRoleAsync`).
- The SPA's `/me` is cached 5 min per context and reloaded when the tab gets the focus back (since M1.5.3):
  permission changes show in the UI then, after a reload/switch, or right after the first 403 (no polling).
- Owner roles have no rows, so `RolePermissions` can't express "Owner minus X" (by design: Owner is locked).
- `[Requires]` is applied when reading (above) **and**, since M1.5.3, when a role is saved: `CreateRole` /
  `UpdateRole` store the closure (`PermissionCatalog.WithRequirements`), so `RolePermissions` stays truthful (rows
  seeded or edited in psql before may still lack requirements; reading adds them anyway).
- `RolePermission` has no clinic filter of its own; never add a `DbSet` for it or query it directly.
- `PermissionCatalog` order is reflection order (declaration order in practice).
- Platform context: `/me` permissions are `[]`. The admin endpoints use the `PlatformAdmin` policy instead of
  permissions (M1.5 design D1; platform permission keys may come later).
- A 403 from a page query shows both the toast and the page's own error state (accepted: the toast
  says why).
- The disabled Delete in the protocol editor is not keyboard-focusable, so its tooltip is mouse/touch only.
- The sidebar is empty for a moment after a context switch, while `/me` loads.
- (Older than M1.3) `/protocols/999` shows "This item no longer exists" with a Retry that can't help,
  and deleting from the protocol editor refetches the deleted protocol once (a 404 in the console).

## Testing notes
Automated since M1.6 ([testing README](../../testing/README.md)): catalog area
[ACC](../../testing/catalog/acc.md) (the permission catalog, default roles, endpoint
gating, the 403 codes, changes while the user works, gating in the UI, `/me`); a change here adds or fixes its cases
and tests.

| Level | Tests |
|---|---|
| unit | `tests/ClinicHub.UnitTests/Access/Authorization/` (`PermissionCatalog`, `PermissionSet`); Vitest `ClinicHub.Web/src/i18n/locales/locales.test.ts` (permission labels) |
| api | `tests/ClinicHub.IntegrationTests/Access/` (every endpoint's permission, the access cache's post-commit invalidation: change → next request, no waiting) (`./test.ps1 -Area access`) |
| ui | `ClinicHub.Web/src/features/access/components/PermissionControls.test.tsx`, `src/app/App.access.test.tsx`, the pages' `*.access.test.tsx` / `crossCutting` tests |
| e2e | `ClinicHub.Web/e2e/access/permissions.spec.ts` (each default role and a custom one) |

Mutation: `PermissionService.cs` is a critical file (85%, scored by the `access` tests:
[testing README § Mutation testing](../../testing/README.md#mutation-testing)). Not automated (`manual`, ACC-054): a
change made directly in the database applies within about 30 s (the cache's local expiry; documented, not tested).

### Before M1.6: manual verification (record)

Kept because test cases cite it (e.g. ACC-040, ACC-050); names as they were then (groups: protocols since M1.7a). Verified manually, API in Development on a reset DB (`docker compose
down -v`, `docker compose up -d`, `dotnet ef database update`: `Initial` + `AddRoles`; also reverted
to `Initial` and re-applied):
- Seed: 3 roles per demo clinic (+ Viewer in the second), Owner with 0 permission rows, Doctor 11,
  Assistant 9; staff roles in the right clinics.
- Owner (Demo clinic): `/me` = 11 keys, context roles `["Owner"]`; list, details, groups, create all 2xx.
- Assistant (Demo clinic): 9 keys; `DELETE /drugs/2` → 403 `forbidden`; `PUT` → 200.
- Viewer (Second demo clinic): 4 keys; GETs 200; POST/PUT/DELETE on drugs and groups → 403 `forbidden`.
- Super admin: template context `/me` = 11 keys, no staff, create + delete a drug; platform token →
  `/drugs` 403 `forbidden`, `/me` `[]`; `/permissions` 200 with any token, 401 without.
- Cache: 5 requests after login → 1 staff query + 1 role query in the EF SQL log; 5 more → none.
  After the review fixes: 20 parallel requests right after login → all 200, 1 staff load.
- Inactive staff in a suspended clinic → `clinicSuspended`; reactivating the clinic → `noAccess`.
- Review cycle 2 (three agents: adversarial API probe with forged tokens, UI QA in the browser for
  every role incl. Arabic and 375 px, docs vs code): no bypass with issued tokens; forged tokens with
  mismatching ids → 401/403. Fixed: keyboard access to drug details, Retry progress, the editor's exit
  for a role without `groups.list`, cache keys now
  include the token's ids (a forged token could mis-tag an entry), suspended template → `clinicSuspended`,
  `drugs.delete` now requires `drugs.details` (the delete warning lists the groups), and doc fixes.
- Review cycle 1 (two review agents, backend + frontend): fixed a shared-load bug (a cache miss ran on
  the first caller's `DbContext`; aborting that request made the waiting ones 500), null caching for
  mismatching ids, the code priority, a false "no permission" when `/me` fails, the disabled-control
  ref, the groups Edit link, focus in the catalog, the empty Actions column, and a dev seed crash
  when both dev phones are equal.
- Deactivating the staff row in psql: same token still 200 (cached); after a refresh (which moved the
  session to the other clinic) the old token → 403 `noAccess`. Suspending the clinic: after a refresh →
  403 `clinicSuspended`. Without any refresh, the deactivation applied after ~35 s (30 s local expiry).
- Browser (Vite + this API): Viewer: `/` redirects to `/groups`, nav without Prescription, no
  New/Edit/Delete, group opens read-only, `/groups/new` → "No permission", a drug row opens "Drug
  details". Assistant (Arabic, RTL): prescription page, Add + Edit but no Delete on drugs, group editor
  Delete disabled with the Arabic tooltip. Removing `groups.list` from the Assistant role in psql: the
  next groups request → 403 → Arabic "forbidden" toast, `/me` reloaded, Groups gone from the nav and the
  no-permission page shown. No console errors.
- M1.5.3 (roles and staff through the admin API, smoke test on `:5055`,
  [platform admin](../platform-admin/tech.md#testing-notes)), each with the cache warmed first: the Assistant role
  losing `drugs.create` → the assistant's next `POST /drugs` 403 `forbidden`; deactivated → `noAccess`, reactivated →
  200 with the same token; removed → `noAccess` and the clinic leaves `/auth/contexts`; re-added → 200 after a refresh.
- M1.5.1 (clinic lifecycle, smoke test on `:5055`, [platform admin](../platform-admin/tech.md#testing-notes)):
  suspending a clinic → its owner's and assistant's next catalog request 403 `clinicSuspended`, activating → 200
  again, deleting (even while suspended) → 403 `noAccess` and the clinic leaves `/auth/contexts`; all without
  waiting for the 30 s cache, through the post-commit invalidation.
- M1.4 part 3 (Access moved to Application/Infrastructure): the 403s (`forbidden` for a missing
  permission or a no-context token, `noAccess`, `clinicSuspended`, the Assistant's delete, the Viewer's
  create) answer exactly as before (contract diff in [login testing notes](../auth/tech.md#testing-notes));
  `/permissions` gains `module` (`catalog` ×10, `prescription` ×1), same keys and order.
