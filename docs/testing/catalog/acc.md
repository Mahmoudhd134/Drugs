# ACC — Permissions and access

Sources: [access business](../../features/access/business.md), [access tech](../../features/access/tech.md),
[tech overview § Conventions](../../tech/overview.md#conventions), [access § القواعد](../../features/access/business.md#القواعد-التشغيلية).

## Permission catalog

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ACC-001 | Given a clinic token, when `GET /permissions`, then 200 with the 11 entries of an ordinary clinic `{ key, module, resource, action, requires[] }` in order `drugs.list, drugs.details, drugs.create, drugs.update, drugs.delete, protocols.list, protocols.details, protocols.create, protocols.update, protocols.delete, prescriptions.create` | P1 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-002 | Given `GET /permissions`, then `module` is `catalog` for the 10 drug/protocol keys and `prescription` for `prescriptions.create` | P2 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-003 | Given `GET /permissions`, then `requires` holds the direct requirements only (not transitive), as in the business table: `drugs.details`, `drugs.create` → `drugs.list`; `drugs.update`, `drugs.delete` → `drugs.details`; `protocols.details`, `protocols.delete` → `protocols.list`; `protocols.create` → `protocols.list` + `drugs.list`; `protocols.update` → `protocols.details` + `drugs.list`; `prescriptions.create` → `drugs.list` | P1 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-004 | Given a platform or no-context token, when `GET /permissions`, then 200; without a token, 401 | P1 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-005 | Given a permission set `{drugs.update}`, when expanded (`PermissionSet.Of`), then it holds `drugs.update`, `drugs.details`, `drugs.list` (transitive); `{protocols.update}` → + `protocols.details`, `protocols.list`, `drugs.list` | P1 | unit | [access tech § Backend](../../features/access/tech.md#backend) |
| ACC-006 | Given `PermissionSet`, then `Has`, `HasAll`, `HasAny`, `IsAll` and `ToList()` (catalog order) answer correctly, incl. the Owner's "all" (11 in an ordinary clinic, every registered one in a trial clinic; a role set holding every key is not `IsAll`; `HasAll()` of no key is true, `HasAny()` of no key false) | P2 | unit | [access tech § Backend](../../features/access/tech.md#backend) |
| ACC-007 | Given a bad declaration (key not `resource.action`, duplicate key, unknown requirement, resource class without a module, key prefix ≠ class), when the catalog is built, then it throws (the app refuses to start) | P2 | unit | [access tech § Backend](../../features/access/tech.md#backend) |
| ACC-008 | Given the SPA's `permissions.ts`, then it holds exactly the backend's 46 keys | P1 | unit | [access tech § Frontend](../../features/access/tech.md#frontend-srcfeaturesaccess) |
| ACC-009 | Given every permission key, resource and module, then the English and the Arabic texts have its label (`permissions.*`, `permissionResources.*`, `permissionModules.*`); e.g. `drugs.delete` = «حذف الأدوية» | P2 | unit | [access § القواعد](../../features/access/business.md#القواعد-التشغيلية) |
| ACC-092 | Given `Permissions` split over one file per module, when the catalog is built, then its keys are 46, first the 11 of ACC-001 in that order, taken from the written list of resources, not from the files | P0 | unit | [access tech § Backend](../../features/access/tech.md#backend) |
| ACC-093 | Given a resource class missing from that list, or in it twice, when the catalog is built, then it throws (the app refuses to start) and names the class | P1 | unit | [access tech § Backend](../../features/access/tech.md#backend) |
| ACC-094 | Given the SPA's permission files joined, then the 11 keys of ACC-001 come first, in the API's order | P2 | unit | [access tech § Frontend](../../features/access/tech.md#frontend-srcfeaturesaccess) |
| ACC-095 | Given the role editor in Arabic and in English, then its 11 boxes are in the order of ACC-001 | P1 | ui | [access tech § API](../../features/access/tech.md#api) |
| ACC-096 | Given an ordinary clinic, then its permissions are the 11 of ACC-001 by name, whatever else is registered; given a trial clinic, then every registered one | P0 | unit | [access tech § Backend](../../features/access/tech.md#backend) |

## Default roles and who can do what

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ACC-010 | Given an Owner of an ordinary clinic, when `GET /me`, then all 11 keys and the context's `roles` = `["Owner"]`; every catalog call on own drugs succeeds, and `PUT`/`DELETE /drugs/{shared id}` → 409 `sharedDrugReadOnly` (CAT-019) | P0 | api | [access § المستخدمون](../../features/access/business.md#المستخدمون), [design D2](../../design/m1.7-shared-catalog.md#d2-writes-shared-rows-only-through-the-admin-catalog-use-cases) |
| ACC-011 | Given a Doctor of an ordinary clinic, when they delete an own drug and a protocol, then 204 each; `/me` lists 11 keys | P0 | api | [access § الأدوار الافتراضية](../../features/access/business.md#الأدوار-الافتراضية-في-كل-عيادة) |
| ACC-012 | Given an Assistant, when `DELETE /drugs/{id}` or `DELETE /protocols/{id}`, then 403 `forbidden` and the row still exists; create and update succeed | P0 | api | [access § الأدوار الافتراضية](../../features/access/business.md#الأدوار-الافتراضية-في-كل-عيادة) |
| ACC-013 | Given a read-only role (`drugs.list`, `drugs.details`, `protocols.list`, `protocols.details`), when it calls the GETs, then 200; every POST/PUT/DELETE on drugs and protocols → 403 `forbidden`; `/me` = 4 keys | P1 | api | [access tech § Dev seed](../../features/access/tech.md#dev-seed) |
| ACC-014 | Given the super admin in the template, when `GET /me`, then 11 keys and `staff: null`; creating and deleting a drug succeed | P0 | api | [access § المستخدمون](../../features/access/business.md#المستخدمون) |
| ACC-015 | Given a super admin who is also staff of a regular clinic with only the Assistant role, when they work in that clinic, then they have the Assistant's 9 keys (not all) | P1 | api | [access tech § Backend](../../features/access/tech.md#backend) |
| ACC-016 | Given a staff member with two roles, then `/me` and the API allow the union of both roles' permissions | P0 | api | [access § المستخدمون](../../features/access/business.md#المستخدمون) |
| ACC-017 | Given a staff member with the Owner role and another role, then they have every permission | P2 | api | [access tech § Backend](../../features/access/tech.md#backend) |
| ACC-018 | Given a role stored with `drugs.update` only (rows edited by hand), when its holder calls `GET /drugs/{id}`, then 200 (requirements are added when reading) | P1 | api | [access tech § Backend](../../features/access/tech.md#backend) |
| ACC-019 | Given a `RolePermissions` row with a key not in the catalog, when its holder works, then the key is ignored (no error, grants nothing) | P2 | api | [access tech § Data model](../../features/access/tech.md#data-model) |
| ACC-020 | Given a staff member with no role (database edit), then every catalog route → 403 `forbidden` and `/me` permissions = `[]` | P2 | api | [access tech § Backend](../../features/access/tech.md#backend) |
| ACC-021 | Given a clinic's roles, then a second `IsOwner` role in the same clinic is rejected by the partial unique index | P2 | api | [access tech § Data model](../../features/access/tech.md#data-model) |

## Endpoint gating (API): one permission per endpoint

Each row: a role holding the key (stored alone; its requirements are added) → 2xx; a role holding only the key's
requirements → 403 `forbidden`.

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ACC-022 | `GET /drugs` needs `drugs.list` | P0 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-023 | `GET /drugs/{id}` needs `drugs.details` | P0 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-024 | `GET /drugs/{id}/protocols` needs `drugs.details` | P0 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-025 | `POST /drugs` needs `drugs.create` (without it: 403 and no drug created) | P0 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-026 | `PUT /drugs/{id}` needs `drugs.update` (without it: 403 and the drug unchanged) | P0 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-027 | `DELETE /drugs/{id}` needs `drugs.delete` (without it: 403 and the drug kept) | P0 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-028 | `GET /protocols` needs `protocols.list` | P0 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-029 | `GET /protocols/{id}` needs `protocols.details` | P0 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-030 | `POST /protocols` needs `protocols.create` (without it: 403, nothing created) | P0 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-031 | `PUT /protocols/{id}` needs `protocols.update` (without it: 403, unchanged) | P0 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-032 | `DELETE /protocols/{id}` needs `protocols.delete` (without it: 403, kept) | P0 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-033 | Given a forbidden request with an invalid body (e.g. Assistant `DELETE`, Viewer `POST /drugs` with an empty name), then 403 `forbidden` (permission checked before model binding and validation, so even a body that is not JSON gets 403) | P2 | api | [access tech § Backend](../../features/access/tech.md#backend) |

## Clinic access checks and 403 codes

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ACC-034 | Given a platform token, when any catalog route is called (`/drugs…`, `/drugs/tree`, `/drug-categories`, `/protocols…`), then 403 `forbidden` | P0 | api | [access tech § API](../../features/access/tech.md#api), [design D8](../../design/m1.7-shared-catalog.md#d8-api) |
| ACC-035 | Given a no-context token, when any catalog route is called, then 403 `forbidden` | P0 | api | [auth tech § API](../../features/auth/tech.md#api) |
| ACC-036 | Given a deactivated staff member (active clinic) with a valid token, when any catalog route is called, then 403 `noAccess` | P0 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-037 | Given a staff member whose staff row was removed, when any catalog route is called with their token, then 403 `noAccess` | P0 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-038 | Given a suspended clinic, when its staff call any catalog route, then 403 `clinicSuspended` | P0 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-039 | Given a deleted clinic (also when it is suspended), when its staff call any catalog route, then 403 `noAccess` (never `clinicSuspended`) | P0 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-040 | Given a deactivated staff member in a suspended clinic, then `clinicSuspended`; after the clinic is activated, then `noAccess` | P1 | api | [access tech § Testing notes](../../features/access/tech.md#testing-notes) |
| ACC-041 | Given a suspended clinic and a missing permission, then `clinicSuspended`; given a deactivated staff member and a missing permission, then `noAccess` (`clinicSuspended` > `noAccess` > `forbidden`) | P1 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-042 | Given a super admin's template token, when the user is no longer a super admin, then catalog routes → 403 `noAccess` | P1 | api | [access tech § Backend](../../features/access/tech.md#backend) |
| ACC-043 | Given the template suspended in the database, when the super admin works in it, then 403 `clinicSuspended` | P2 | api | [access tech § Backend](../../features/access/tech.md#backend) |
| ACC-044 | Given a token with mismatching ids (signed with the test key) was used, when the real owner's token is used afterwards, then it still answers 200 (the forged one got its own cache entry) | P2 | api | [access tech § Cache](../../features/access/tech.md#cache-accesscache) |
| ACC-045 | Given a clinic token of a user who lost that clinic (deactivated, removed, clinic suspended or deleted), when `GET /me`, then 200 with `context: null`, `staff: null`, `permissions: []` (the SPA then re-checks) | P1 | api | [auth tech § API](../../features/auth/tech.md#api) |

## Changes while the user works (API, post-commit invalidation, no waiting)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ACC-046 | Given an Assistant's cache is warm, when the admin removes `drugs.create` from the Assistant role, then their next `POST /drugs` (same token) → 403 `forbidden` while `GET /drugs` still answers 200; restored → `POST` 201 | P0 | api | [access § القواعد](../../features/access/business.md#القواعد-التشغيلية) |
| ACC-047 | Given an Assistant's cache is warm, when the admin adds `drugs.delete` to the Assistant role, then their next `DELETE /drugs/{id}` → 204 | P1 | api | [access § القواعد](../../features/access/business.md#القواعد-التشغيلية) |
| ACC-048 | Given an Assistant's cache is warm, when the admin gives them the Doctor role, then their next delete succeeds; when it is taken away again, then 403 | P1 | api | [access § القواعد](../../features/access/business.md#القواعد-التشغيلية) |
| ACC-049 | Given a warm cache, when the admin deactivates the staff member, then their next request → 403 `noAccess`; reactivated → 200 with the same token | P0 | api | [access § القواعد](../../features/access/business.md#القواعد-التشغيلية) |
| ACC-050 | Given a warm cache, when the admin removes the staff member, then their next request → 403 `noAccess` and the clinic leaves `/auth/contexts`; re-added → 200 after a refresh | P0 | api | [access tech § Testing notes](../../features/access/tech.md#testing-notes) |
| ACC-051 | Given a warm cache, when the admin suspends the clinic, then the next request of each of its staff → 403 `clinicSuspended`; activated → 200 | P0 | api | [access § القواعد](../../features/access/business.md#القواعد-التشغيلية) |
| ACC-052 | Given a warm cache, when the admin deletes the clinic, then the next request → 403 `noAccess` and the clinic leaves `/auth/contexts` | P0 | api | [access § القواعد](../../features/access/business.md#القواعد-التشغيلية) |
| ACC-053 | Given a staff member deactivated directly in the database, when the user's session refreshes (moving to their other clinic), then the old clinic token → 403 `noAccess` at once | P2 | api | [access tech § Cache](../../features/access/tech.md#cache-accesscache) |
| ACC-054 | Given a change made directly in the database without a refresh (staff flag, or a role's permissions), then it applies within about 30 s (documented, not automated: design D3) | P2 | manual | [access § القواعد](../../features/access/business.md#القواعد-التشغيلية) |
| ACC-055 | Given 20 parallel requests right after login, then all answer 200 and the staff access is loaded once | P2 | api | [access tech § Cache](../../features/access/tech.md#cache-accesscache) |
| ACC-056 | Given a cache miss shared by several requests, when the first request is aborted, then the others still succeed | P2 | api | [access tech § Cache](../../features/access/tech.md#cache-accesscache) |

## Gating in the UI

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ACC-057 | Given Owner, Doctor or Assistant, then the sidebar shows Prescription, Protocols and Drugs; given the read-only role, only Protocols and Drugs | P0 | e2e | [access § السيناريوهات](../../features/access/business.md#سيناريوهات-الاستخدام) |
| ACC-058 | Given a role without `prescriptions.create`, when `/` opens, then the first allowed page opens (read-only role → `/protocols`) | P0 | e2e | [access § السيناريوهات](../../features/access/business.md#سيناريوهات-الاستخدام) |
| ACC-059 | Given a role that can open no page, when `/` opens, then the no-permission page shows without its home link (no loop) | P2 | ui | [access tech § Frontend](../../features/access/tech.md#frontend-srcfeaturesaccess) |
| ACC-060 | Given a URL the user may not open (read-only role → `/protocols/new`), then «لا توجد صلاحية» + «ليست لديك صلاحية لفتح هذه الصفحة. اطلبها من مالك العيادة إن احتجت إليها.» + «الذهاب إلى صفحة البداية» (en "No permission" + "You don't have permission to open this page. Ask the clinic owner if you need it." + "Go to the start page") | P0 | e2e | [access § الرسائل](../../features/access/business.md#الرسائل-التي-تظهر-للمستخدم) |
| ACC-061 | Given the read-only role on Drugs, then no «إضافة دواء», no Actions column, and a row opens the read-only drug details dialog (also with Enter/Space) | P0 | e2e | [access tech § Frontend](../../features/access/tech.md#frontend-srcfeaturesaccess) |
| ACC-062 | Given an Assistant on Drugs, then Add shows, the edit icon shows on own rows only, the delete icon does not, and an own row opens the editor; shared rows have no edit icon and open the read-only details | P0 | e2e | [access § السيناريوهات](../../features/access/business.md#سيناريوهات-الاستخدام), [design D9](../../design/m1.7-shared-catalog.md#d9-frontend) |
| ACC-063 | Given a role with `drugs.list` only, then drug rows (own and shared) don't open and aren't focusable, and the Actions column is hidden (the shared details need `drugs.details`, like own rows) | P2 | ui | [access tech § Frontend](../../features/access/tech.md#frontend-srcfeaturesaccess), [design D9](../../design/m1.7-shared-catalog.md#d9-frontend) |
| ACC-064 | Given Protocols without `protocols.create` / `protocols.update` / `protocols.delete`, then «بروتوكول جديد», the edit link and the delete icon are hidden each, and the actions bar is hidden when neither edit nor delete applies | P1 | ui | [access tech § Frontend](../../features/access/tech.md#frontend-srcfeaturesaccess) |
| ACC-065 | Given Protocols without `protocols.details`, then a card doesn't open the protocol | P2 | ui | [access tech § Frontend](../../features/access/tech.md#frontend-srcfeaturesaccess) |
| ACC-066 | Given an Assistant in the protocol editor, then Delete is shown disabled, and hovering or tapping it shows «ليست لديك صلاحية» (en "You don't have permission") | P1 | ui+e2e | [access § الرسائل](../../features/access/business.md#الرسائل-التي-تظهر-للمستخدم) |
| ACC-067 | Given the protocol editor, when Save, Cancel or Back is used, then `/protocols` opens | P2 | ui | [access tech § Frontend](../../features/access/tech.md#frontend-srcfeaturesaccess) |
| ACC-068 | Given the prescription page, then the Protocols tab shows only with `protocols.list` and the Drugs tab only with `drugs.list`, and the visible one has the focus | P1 | ui | [access § الصلاحيات](../../features/access/business.md#الصلاحيات) |
| ACC-069 | Given a catalog panel with neither tab allowed (component test), then «ليست لديك صلاحية للبحث في الأدوية أو البروتوكولات.» | P2 | ui | [access tech § Frontend](../../features/access/tech.md#frontend-srcfeaturesaccess) |
| ACC-070 | Given `PermissionButton` / `PermissionIconButton` / `PermissionMenuItem` / `PermissionFab` / `withPermission` / `<Can>`, then denied → hidden by default, `whenDenied="disable"` → disabled with the tooltip on a wrapping span; `anyOf` / `allOf` rules hold | P1 | ui | [access tech § Frontend](../../features/access/tech.md#frontend-srcfeaturesaccess) |
| ACC-071 | Given `/me` is loading, when a gated route opens, then a spinner until it answers | P2 | ui | [access tech § Frontend](../../features/access/tech.md#frontend-srcfeaturesaccess) |
| ACC-072 | Given `/me` fails (network or 5xx), when a gated route opens, then the load error with «إعادة المحاولة» (showing progress) shows, not the no-permission page; Retry recovers | P1 | ui | [access tech § Frontend](../../features/access/tech.md#frontend-srcfeaturesaccess) |
| ACC-073 | Given each default role and the read-only role, when they visit every page they can open, then no request answers 403 (pages never call endpoints they may not use) | P1 | e2e | [access tech § Frontend](../../features/access/tech.md#frontend-srcfeaturesaccess) |
| ACC-091 | Given `drugs.delete` (so `drugs.details`), then shared rows have no delete button and `GET /drugs/{shared id}/protocols` is never called for them | P2 | ui | [design D9](../../design/m1.7-shared-catalog.md#d9-frontend) |

## Permission changes in the open app

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ACC-074 | Given an Assistant on the Protocols page, when `protocols.list` is removed from their role and the next protocols request runs, then one toast «غير مسموح لك بهذا الإجراء.» (en "You are not allowed to do this."), `/me` reloads, Protocols leaves the sidebar and the no-permission page shows | P0 | e2e | [access § القواعد](../../features/access/business.md#القواعد-التشغيلية) |
| ACC-075 | Given an Assistant editing a drug, when `drugs.update` is removed and they save, then «غير مسموح لك بهذا الإجراء.» shows, nothing is saved, `/me` reloads and the edit controls disappear | P1 | e2e | [access § القواعد](../../features/access/business.md#القواعد-التشغيلية) |
| ACC-076 | Given a permission was given or taken while the user was in another program, when the app's tab gets the focus back, then `/me` reloads and the UI updates without any action | P1 | e2e | [access § القواعد](../../features/access/business.md#القواعد-التشغيلية) |
| ACC-077 | Given several queries answer 403 `forbidden` at once, then one toast only (one toast id) | P2 | ui | [access tech § Frontend](../../features/access/tech.md#frontend-srcfeaturesaccess) |
| ACC-078 | Given the context switches, then `usePermissions()` re-renders with the new context's `/me` (no permissions of the old clinic) | P1 | ui | [access tech § Frontend](../../features/access/tech.md#frontend-srcfeaturesaccess) |

## `/me`

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ACC-079 | Given a clinic token, when `GET /me`, then `{ user: { id, phone (E.164), isSuperAdmin: false }, context, staff: { id, fullName }, permissions }` with the expanded keys in catalog order | P1 | api | [auth tech § API](../../features/auth/tech.md#api) |
| ACC-080 | Given a platform token, when `GET /me`, then `isSuperAdmin: true`, `staff: null`, `permissions: []` | P1 | api | [access tech § Edge cases](../../features/access/tech.md#edge-cases--limitations) |
| ACC-081 | Given a no-context token, when `GET /me`, then `context: null`, `permissions: []` | P2 | api | [access tech § API](../../features/access/tech.md#api) |
| ACC-082 | Given no token, when `GET /me`, then 401 | P1 | api | [auth tech § API](../../features/auth/tech.md#api) |
| ACC-083 | Given a staff member with several roles, then `Context.roles` lists Owner first, then the others by name; in the template, `[]` | P2 | api | [access tech § API](../../features/access/tech.md#api) |

## Rename groups → protocols (M1.7a)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ACC-084 | Given the permission catalog after M1.7a, then `protocols.list/details/create/update/delete` exist with the same requirements as the old `groups.*`, and no `groups.*` key remains | P0 | api | [design D10](../../design/m1.7-shared-catalog.md#d10-rename-groups--protocols) |
| ACC-085 | Given a role holding `groups.update` before the migration, then after it the role holds `protocols.update` (+ its requirements), and on a freshly started app (as after a deploy) its staff keep the same rights at their next request, without logging in again | P0 | api | [design D10](../../design/m1.7-shared-catalog.md#d10-rename-groups--protocols) |
| ACC-086 | Given the role editor, then the resource reads «البروتوكولات» / "Protocols" in the module «الأدوية والبروتوكولات» / "Drugs and protocols", and its permissions «عرض قائمة البروتوكولات والبحث فيها», «فتح بروتوكول», «إضافة بروتوكولات», «تعديل البروتوكولات», «حذف البروتوكولات» (en "See the protocol list and search it", "Open a protocol", "Add protocols", "Edit protocols", "Delete protocols") | P1 | ui | [design D10](../../design/m1.7-shared-catalog.md#d10-rename-groups--protocols) |
| ACC-087 | Given the Viewer (`drugs.list`, `drugs.details`, `protocols.list`, `protocols.details`), then on the drugs page shared and own rows open the read-only details, the toggle works, and nothing can be added, edited or deleted | P1 | e2e | [design D9](../../design/m1.7-shared-catalog.md#d9-frontend) |
| ACC-088 | Given `RenameGroupsToProtocols`, then only keys **starting** with `groups.` change, the rows of every clinic (deleted ones and the template included) move, and no role ends up with a duplicate key | P1 | api | [design D10](../../design/m1.7-shared-catalog.md#d10-rename-groups--protocols) |
| ACC-089 | Given `DefaultRoles` and the dev seed after M1.7a, then no `groups.*` key anywhere, and the Viewer keeps exactly `drugs.list`, `drugs.details`, `protocols.list`, `protocols.details` | P1 | api | [design D10](../../design/m1.7-shared-catalog.md#d10-rename-groups--protocols) |
| ACC-090 | Given a role with `protocols.list` + `protocols.details` only (no `drugs.list`), when a protocol with shared, own and withdrawn lines opens, then it is read-only with the chips and the alert, and no request goes to `/drugs/tree` or `/drug-categories` (no 403 toast) | P1 | e2e | [design D6](../../design/m1.7-shared-catalog.md#d6-withdrawn-shared-drugs), [design D9](../../design/m1.7-shared-catalog.md#d9-frontend) |
