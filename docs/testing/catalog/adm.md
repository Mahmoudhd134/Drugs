# ADM — Platform admin

Sources: [platform admin business][adm-b-screens] (screens, [rules][adm-b-rules], [roles][adm-b-roles],
[staff][adm-b-staff], [messages][adm-b-msg]), [platform admin tech][adm-t-api] ([roles and staff API][adm-t-rs],
[provisioning][adm-t-prov], [frontend][adm-t-fe], [roles and staff screens][adm-t-rsui], [edge cases][adm-t-edge]),
[M1.5 design][adm-d-api] (D1, D4, D5, D7, [errors][adm-d-err]), [access business][adm-a-rules] ([messages][adm-a-msg]),
[business overview][adm-o-rules].

Fixtures used below: the template (T) with 2 drugs and 1 protocol whose line 2 overrides the dosing (taper, eye `ask`);
clinic A (owner O, assistant S with Assistant), clinic B (owner O, S with a custom read-only role), the super admin (SA).
"Every admin route" = `GET/POST /admin/clinics`, `GET/PUT/DELETE /admin/clinics/{id}`, `POST …/{id}/suspend|activate`,
`GET/POST …/{id}/roles`, `PUT/DELETE …/roles/{roleId}`, `GET/POST …/{id}/staff`, `PUT/DELETE …/staff/{staffId}`.

## Admin authorization and entry

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-001 | Given no access token, when calling every admin route, then 401 `unauthorized` and nothing changes | P0 | api | [tech API][adm-t-api] |
| ADM-002 | Given an expired access token of SA (platform context), when calling `GET /admin/clinics`, then 401 `unauthorized` | P1 | api | [tech API][adm-t-api] |
| ADM-003 | Given owner O's clinic-context token, when calling every admin route (incl. `POST /admin/clinics`), then 403 `forbidden` and nothing is written | P0 | api | [design D1][adm-d-d1] |
| ADM-004 | Given assistant S's clinic-context token, when calling every admin route, then 403 `forbidden` | P0 | api | [design D1][adm-d-d1] |
| ADM-005 | Given O's no-context token (before picking a clinic), when calling `GET /admin/clinics`, then 403 `forbidden` | P1 | api | [tech API][adm-t-api] |
| ADM-006 | Given SA's **template-context** token, when calling every admin route, then 403 `forbidden` | P0 | api | [tech API][adm-t-api] |
| ADM-007 | Given O's token for clinic A, when calling `/admin/clinics/{A}/roles` and `/staff` (own clinic, GET/POST/PUT/DELETE), then 403 `forbidden` (clinics can't manage their own roles/staff) | P0 | api | [business: users][adm-b-users] |
| ADM-008 | Given a staff token, when calling `/admin/clinics/{unknownId}/roles`, then 403 `forbidden` (the policy runs before the clinic filter; no 404 leaks existence) | P1 | api | [tech roles/staff][adm-t-rs] |
| ADM-009 | Given SA's platform token, when calling `GET /admin/clinics`, then 200 | P0 | api | [tech API][adm-t-api] |
| ADM-010 | Given SA in the platform context, then the app bar shows "Platform admin" and the sidebar is «العيادات»، «الأدوية»، «التصنيفات»، «تعديل العيادة النموذجية» ("Clinics", "Drugs", "Categories", "Edit template clinic"), each opening its page | P1 | e2e | [business: screens][adm-b-screens], [design D9](../../design/m1.7-shared-catalog.md#d9-frontend) |
| ADM-011 | Given SA in the platform context, when opening `/platform`, then `/admin`; when opening `/admin/anything`, then `/admin` | P2 | ui | [tech frontend][adm-t-fe] |

## Demoted super admin

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-012 | Given SA holds a platform access token, when the API restarts with SA's phone removed from `Platform:SuperAdminPhones`, then the old token gets 403 `forbidden` on `GET /admin/clinics` | P0 | api | [design D1][adm-d-d1] |
| ADM-013 | Given SA was demoted and has no clinic, when logging in again with a correct code, then 403 `noAccess` (no platform context offered) | P1 | api | [business: users][adm-b-users] |
| ADM-014 | Given the API restarts with the phone added back, when SA logs in again, then the platform context is offered and `GET /admin/clinics` answers 200 | P2 | api | [design D1][adm-d-d1] |
| ADM-015 | Given SA logged out, when the platform access token (not yet expired, ≤ 15 min) calls `GET /admin/clinics`, then 200 (accepted: the policy checks the flag, not the session) | P2 | api | [tech edge cases][adm-t-edge] |

## Clinics list (API)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-016 | Given the template, A, B and a deleted clinic C, when `GET /admin/clinics`, then items are A and B only (no template, no deleted) | P0 | api | [business: scenarios][adm-b-scen] |
| ADM-017 | Given A, then its summary is `{id, name, status:"active", staffCount, createdAt}` with `staffCount` = active staff only (an inactive member is not counted) | P1 | api | [tech API][adm-t-api] |
| ADM-018 | Given "Demo clinic" and "Second demo clinic", when `search=DEMO`, then both (case-insensitive contains), "Demo clinic" first (names starting with the term first) | P1 | api | [tech API][adm-t-api] |
| ADM-019 | Given two clinics with the same name, when listed, then they are ordered by name then id | P2 | api | [tech API][adm-t-api] |
| ADM-020 | Given A active and B suspended, when `status=suspended`, then only B; `status=active` → only A; no `status` → both | P1 | api | [tech API][adm-t-api] |
| ADM-021 | Given `status= Suspended ` (spaces, capitals), then it filters as `suspended` (trimmed, lower-cased) | P2 | api | [tech API][adm-t-api] |
| ADM-022 | Given `status=foo`, then 200 with an empty page (not 400) | P2 | api | [tech edge cases][adm-t-edge] |
| ADM-023 | Given `search=%00`, then 200 with every clinic (control character dropped); `search=demo%00` → as `demo` | P2 | api | [tech API][adm-t-api] |
| ADM-024 | Given a clinic «عيادة أحمد», when `search=احمد` (alef without hamza), then it is found: the search is Arabic-normalized | P1 | api | [tech API][adm-t-api] |
| ADM-025 | Given a deleted clinic named "Gone", when `search=Gone` with any status, then no item (deleted never listed, also not under `suspended`) | P1 | api | [business: rules][adm-b-rules] |
| ADM-026 | Given 25 clinics, when no paging params, then pageSize 20, page 1, `totalCount` 25 | P1 | api | [tech API][adm-t-api] |
| ADM-027 | Given 25 clinics, when `pageSize=100` → 100 asked (all 25); `pageSize=101` and `pageSize=1000` → clamped to 100 | P1 | api | [tech API][adm-t-api] |
| ADM-028 | Given `pageSize=1` → 1 item; `pageSize=0` → clamped to 1; `page=0` / `page=-1` → page 1 | P2 | api | [tech API][adm-t-api] |
| ADM-029 | Given `page=2147483647&pageSize=100`, then 200 with an empty page (page clamped, no overflow/500) | P2 | api | [tech frontend][adm-t-fe] |
| ADM-030 | Given a search and a filter, then `totalCount` counts the filtered list, not all clinics | P1 | api | [business: screens][adm-b-screens] |
| ADM-287 | Given clinics «عيادة احمد» and «مستشفى النور», when `search=أحمد` → «عيادة احمد», `search=مستشفي` → «مستشفى النور», `search=عياده` → «عيادة احمد» (hamza, ى ↔ ي and ة ↔ ه folded in both directions) | P1 | api | [tech API][adm-t-api] |
| ADM-288 | Given «أمل» and «مركز الأمل», when `search=امل`, then both, «أمل» first (names starting with the folded term first) | P2 | api | [tech API][adm-t-api] |

## Clinics list (screen)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-031 | Given clinics exist, then each row shows the name (a link), the status chip "Active"/"Disabled" («نشطة»/«موقوفة»), active staff and the created date (UI language, Latin digits) | P1 | ui | [business: screens][adm-b-screens] |
| ADM-032 | Given no clinic at all, then «لا توجد عيادات بعد — أنشئ أول عيادة. يستطيع مالكها الدخول فورًا ويجد فيها الأدوية والبروتوكولات الافتراضية.» / "No clinics yet" + "Create the first clinic. …" | P1 | ui | [business: messages][adm-b-msg] |
| ADM-033 | Given a search with no match, then «لا توجد عيادات مطابقة للبحث أو الفلتر.» / "No clinics match your search or filter." | P1 | ui | [business: messages][adm-b-msg] |
| ADM-034 | Given the list is filtered, then the subtitle counts the filtered rows with plural forms: en "0 clinics", "1 clinic", "28 clinics"; ar «0 عيادة», «عيادة واحدة», «عيادتان», «3 عيادات», «11 عيادة» | P2 | ui | [business: screens][adm-b-screens] |
| ADM-035 | Given typing "clin" fast in the search, then one request after typing pauses (300 ms) and a progress bar shows while waiting and loading | P2 | ui | [tech frontend][adm-t-fe] |
| ADM-036 | Given the status filter set to Disabled, then only disabled clinics show; All shows both | P1 | e2e | [business: screens][adm-b-screens] |
| ADM-037 | Given 22+ clinics, when moving to page 2 and changing rows per page (10/20/50), then the rows change accordingly | P1 | e2e | [tech frontend][adm-t-fe] |
| ADM-038 | Given a search, filter and page 2, when opening a clinic then pressing the page's Back (or the browser Back), then the list shows the same search, filter and page | P1 | e2e | [business: screens][adm-b-screens] |
| ADM-039 | Given a search, filter and page, when reloading the browser, then the same list shows (state in the URL, no extra history entries per keystroke) | P2 | e2e | [tech frontend][adm-t-fe] |
| ADM-040 | Given `?search=clinic+2`, when clicking the sidebar's "Clinics", then the search is cleared and the full list shows | P2 | ui | [tech frontend][adm-t-fe] |
| ADM-290 | Given the clinics list (Arabic and English UI, 1280 and 375 px), when typing «عياده احمد» in the search, then «عيادة أحمد» is listed, written as stored | P2 | e2e | [business: rules][adm-b-rules] |
| ADM-041 | Given `?page=99999999999` or a page past the end, then the last page is shown (the request asks page ≤ 1,000,000) | P2 | ui | [tech frontend][adm-t-fe] |
| ADM-042 | Given a row, when clicking anywhere on it, or Tab to the name link then Enter, then the clinic's page opens; the link opens in a new tab with a middle click | P2 | e2e | [tech frontend][adm-t-fe] |
| ADM-043 | Given a long name (157 chars) or Arabic + Latin, then it is cut after 2 lines and the full name is in its tooltip/`title` | P2 | ui | [business: screens][adm-b-screens] |
| ADM-044 | Given the list request fails (500), then «تعذّر تحميل البيانات.» / "Couldn't load data." with «إعادة المحاولة» / "Retry", and Retry loads it | P1 | ui | [business: messages][adm-b-msg] |
| ADM-045 | Given a phone (375 px), then the created-date column and the rows-per-page choice are hidden and the page has no horizontal scroll | P2 | e2e | [tech frontend][adm-t-fe] |

## Create clinic: validation

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-046 | Given name `"   "`, when `POST /admin/clinics`, then 400 `nameRequired` field `name`; nothing written | P1 | api | [tech API][adm-t-api] |
| ADM-047 | Given a name made only of invisible format characters (`"​ ⁠﻿"`), then 400 `nameRequired` | P2 | api | [design errors][adm-d-err] |
| ADM-048 | Given a clinic name of exactly 256 characters, then 201; 257 characters → 400 `nameTooLong` field `name` | P1 | api | [business: rules][adm-b-rules] |
| ADM-049 | Given a name with a NUL, an inner line break, or U+2028/U+2029, then 400 `nameInvalid` field `name`; a trailing line break is trimmed → 201 | P1 | api | [design errors][adm-d-err] |
| ADM-050 | Given a name with a bidi override U+202E (or U+202A–U+202D, isolates U+2066–U+2069), then 400 `nameInvalid` «الاسم يحتوي على رموز غير مسموح بها.» | P1 | api | [business: rules][adm-b-rules] |
| ADM-051 | Given a name with ZWJ (emoji sequence), ZWNJ, or the marks U+200E/U+200F/U+061C, then 201 (allowed) | P2 | api | [design errors][adm-d-err] |
| ADM-052 | Given an Arabic clinic name «عيادة النور» and Arabic owner name, then 201 and both stored exactly as typed (trimmed) | P1 | api | [business: rules][adm-b-rules] |
| ADM-053 | Given owner `fullName` blank, then 400 `nameRequired` field `owner.fullName`; 256 chars → 201; 257 → `nameTooLong`; U+202E → `nameInvalid` (`owner.fullName`) | P1 | api | [tech API][adm-t-api] |
| ADM-054 | Given owner phone `123` or `null`, then 400 `invalidPhone` field `owner.phone` «أدخل رقم موبايل صحيحًا.» | P1 | api | [tech API][adm-t-api] |
| ADM-055 | Given owner phone as `01000000050`, `+201000000050`, `00201000000050` or `+20 100 000 0050`, then 201 and the owner's phone is `+201000000050` | P1 | api | [business: rules][adm-b-rules] |
| ADM-056 | Given the owner phone typed in Arabic-Indic digits «٠١٠٠٠٠٠٠٠٥٠» (create clinic) or a new staff phone the same way (add staff), then 201 and the phone is `+201000000050` | P1 | api | [tech API][adm-t-api] |
| ADM-057 | Given the body has no `owner`, then 400 `invalidRequest` field `owner` | P1 | api | [tech API][adm-t-api] |
| ADM-058 | Given blank name + phone `123` + blank owner name, then 400 with all three errors in order `name`, `owner.phone`, `owner.fullName`, and `code` = `nameRequired` | P2 | api | [tech API][adm-t-api] |
| ADM-059 | Given any validation failure, then no clinic, user, role, staff, drug or protocol row is added | P0 | api | [business: rules][adm-b-rules] |
| ADM-060 | Given the create form submitted empty, then «الاسم مطلوب.» under the clinic name, «رقم الموبايل مطلوب.» under the phone, «الاسم مطلوب.» under the owner name, the focus on the clinic name, no request sent | P1 | ui | [business: screens][adm-b-screens] |
| ADM-061 | Given only the clinic name filled, when submitting, then the focus moves to the phone (first invalid input) | P2 | ui | [business: screens][adm-b-screens] |
| ADM-062 | Given the API answers `invalidPhone` (`owner.phone`), then the message is under the phone and the phone has the focus (once inputs are enabled again) | P1 | ui | [tech frontend][adm-t-fe] |
| ADM-285 | Given owner phone `0223456789` (a landline), when creating a clinic, then 201 and the owner's phone is `+20223456789` (landlines accepted for now, as at login: AUTH-016) | P2 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| ADM-063 | Given the API answers `nameInvalid` on `owner.fullName`, then the message is under the owner name input | P2 | ui | [tech frontend][adm-t-fe] |
| ADM-064 | Given the API answers an error with no field (e.g. 500 generic), then a toast «حدث خطأ ما. حاول مرة أخرى.» and the form keeps its values | P2 | ui | [tech frontend][adm-t-fe] |
| ADM-065 | Given the clinic and owner name inputs, then they accept at most 256 characters (typing more is not possible) | P2 | ui | [business: messages][adm-b-msg] |

## Create clinic: provisioning and the template copy

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-066 | Given `{name:"  Smoke clinic  ", owner:{phone:"01000000009", fullName:" Smoke Owner "}}`, then 201, `Location: /api/v1/admin/clinics/{id}`, name `Smoke clinic`, status `active`, `staffCount` 1, owners `[{fullName:"Smoke Owner", phone:"+201000000009"}]` | P0 | api | [tech API][adm-t-api] |
| ADM-067 | Given a new clinic, then its roles are Owner (`isOwner`, all 11 permissions), Doctor (all 11) and Assistant (9: all but `drugs.delete`, `protocols.delete`), with `staffCount` 1/0/0 | P0 | api | [business: scenarios][adm-b-scen] |
| ADM-068 | Given a new phone, then one new user is created and the owner is an active staff row with only the Owner role | P0 | api | [design D5][adm-d-d5] |
| ADM-069 | Given a new clinic, when its owner logs in with a correct code, then they enter it directly (only context) with all 11 permissions | P0 | api | [business: screens][adm-b-screens] |
| ADM-070 | Given T has 2 own drugs and 1 protocol, then the new clinic has 2 own drugs with the same names, descriptions, default dosings (incl. taper steps), categories, subcategories and ingredients, and 1 protocol with its items in the same order; no shared drug is copied (CAT-221) | P0 | api | [business: scenarios][adm-b-scen], [design § 9 M1.7b](../../design/m1.7-shared-catalog.md#9-sub-features) |
| ADM-071 | Given T's protocol line 2 overrides the dosing (taper 4→3→2→1, eye `ask`, dose from the drug), then the copied line has the same override | P0 | api | [tech provisioning][adm-t-prov] |
| ADM-072 | Given the new clinic's copied protocol, then each own-drug item points to the new clinic's own drug copy (not to T's drug ids), each shared-drug item keeps the same shared id (CAT-219), and T's rows are unchanged | P0 | api | [tech provisioning][adm-t-prov], [design § 9 M1.7b](../../design/m1.7-shared-catalog.md#9-sub-features) |
| ADM-073 | Given a clinic was created, when a T own drug is renamed (template context), then the clinic's copy is unchanged (shared drugs can't be renamed in the template) | P0 | api | [business: rules][adm-b-rules], [design D2](../../design/m1.7-shared-catalog.md#d2-writes-shared-rows-only-through-the-admin-catalog-use-cases) |
| ADM-074 | Given a clinic was created, when its owner edits or deletes a copied own drug or protocol, then T and every other clinic are unchanged | P0 | api | [business: rules][adm-b-rules] |
| ADM-075 | Given T was edited (a drug added) before a create, then the new clinic gets T as it is at that moment (the added drug included) | P1 | api | [tech provisioning][adm-t-prov] |
| ADM-076 | Given an empty T (no own drugs, no protocols), then the create answers 201 with roles and owner, and the clinic has no own drugs and no protocols (it still sees the shared catalog) | P2 | api | [tech provisioning][adm-t-prov], [design § 9 M1.7b](../../design/m1.7-shared-catalog.md#9-sub-features) |
| ADM-077 | Given any seeder fails (roles, owner or catalog copy; e.g. the catalog copy's insert fails), then 500 and nothing is left: no clinic, no new user, no roles, staff, drugs or protocols | P0 | api | [business: rules][adm-b-rules] |
| ADM-078 | Given the phone of S (staff of clinic A as "Dev Assistant"), when creating clinic N with owner name "Sara", then 201, no new user row, the owner is S's user; S's name in A stays "Dev Assistant" | P0 | api | [business: rules][adm-b-rules] |
| ADM-079 | Given S became owner of N while logged in to A, when S's session refreshes or they open "Switch clinic", then N is listed and S enters it as Owner | P1 | api+e2e | [business: scenarios][adm-b-scen] |
| ADM-080 | Given SA's own phone as the new owner, then 201, SA becomes Owner staff there and still has the platform context | P2 | api | [tech edge cases][adm-t-edge] |
| ADM-081 | Given the owner phone of a deleted clinic, then 201 and that user is reused | P2 | api | [tech roles/staff][adm-t-rs] |
| ADM-082 | Given an existing clinic named "Same", when creating another "Same", then 201 (names need not be unique) and the two details differ by their owners | P1 | api | [business: rules][adm-b-rules] |
| ADM-083 | Given a clinic was created, then `GET /admin/clinics` lists it at once with `staffCount` 1, and `GET /admin/clinics/{id}` equals the 201 body | P1 | api | [tech API][adm-t-api] |
| ADM-084 | Given the clock is at a fixed time, then the new clinic's `createdAt` is that time | P2 | api | [tech API][adm-t-api] |
| ADM-085 | Given a valid create form, when double-clicking "Create clinic" («إنشاء العيادة»), then exactly one `POST` is sent and one clinic exists | P0 | e2e | [business: screens][adm-b-screens] |
| ADM-086 | Given a valid create form, when submitting, then the button shows "Creating…" and the inputs are disabled until the answer | P2 | ui | [tech frontend][adm-t-fe] |
| ADM-087 | Given a successful create, then the new clinic's page opens with the toast «تم إنشاء «اسم العيادة»» / "Clinic “…” created", and browser Back does not return to the filled form | P1 | e2e | [business: messages][adm-b-msg] |
| ADM-088 | Given SA creates «عيادة النور» in the Arabic UI with a new owner phone, when that owner logs in, then they land in the clinic and see T's 2 own drugs (on «أدوية العيادة», and among the shared catalog on «الكل») and the protocol with its 2 lines (design done-when) | P0 | e2e | [design goal][adm-d-goal] |
| ADM-089 | Given the create page, then the owner hint reads «يدخل المالك برقم الموبايل هذا. إن كان للرقم حساب من قبل يُستخدم نفس الحساب.» and the template note «تبدأ العيادة بالأدوار الافتراضية (المالك، Doctor، Assistant) ونسخة من الأدوية والبروتوكولات الافتراضية.» (en "The clinic starts with the default roles (Owner, Doctor, Assistant) and a copy of the default drugs and protocols.") | P1 | ui | [business: scenarios][adm-b-scen] |

## Clinic page and Overview

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-090 | Given A with owner O (active) and a second owner P (inactive), when `GET /admin/clinics/{A}`, then `owners` = only O (active Owner holders, by name) with phone E.164 | P1 | api | [tech API][adm-t-api] |
| ADM-091 | Given unknown id `999999`, when GET, PUT, suspend, activate or DELETE, then 404 `notFound` | P0 | api | [tech API][adm-t-api] |
| ADM-092 | Given A, then Overview shows name, status, created date (long, Latin digits), active staff, owners with names and phones (phones LTR in Arabic) | P1 | ui | [business: screens][adm-b-screens] |
| ADM-093 | Given a clinic created at 23:30 UTC, then the list and the Overview show its date in the browser's time zone (the next day for a browser in Cairo) | P2 | ui | [tech frontend][adm-t-fe] |
| ADM-094 | Given a clinic with no active owner (made in the database), then Overview shows «لا يوجد مالك نشط» / "No active owner" | P2 | ui | [tech frontend][adm-t-fe] |
| ADM-095 | Given `/admin/clinics/999999`, then «العيادة غير موجودة» + «هذه العيادة غير موجودة أو تم حذفها.» / "Clinic not found" + "This clinic doesn't exist or was deleted." and «العودة إلى العيادات» / "Back to clinics" opens the list | P1 | e2e | [business: messages][adm-b-msg] |
| ADM-096 | Given ids `05`, `abc`, `0`, `-1`, `99999999999`, then "Clinic not found" (no request sent for a malformed id) | P2 | ui | [tech frontend][adm-t-fe] |
| ADM-097 | Given the clinic details request fails (500), then the header with Back and «تعذّر تحميل البيانات.» with Retry | P2 | ui | [business: messages][adm-b-msg] |
| ADM-098 | Given A's page, then the tabs Overview / Roles / Staff / Print template («نظرة عامة» / «الأدوار» / «الموظفون» / «قالب الطباعة») each have a URL (`/admin/clinics/{A}`, `/roles`, `/staff`, `/print-template`), and a reload keeps the tab | P2 | e2e | [tech frontend][adm-t-fe] |
| ADM-099 | Given a long clinic name, then the page header cuts it after 3 lines with the full name in its tooltip | P2 | ui | [tech frontend][adm-t-fe] |
| ADM-100 | Given A's Staff tab with a search and an open dialog, when navigating to B's Staff tab (e.g. Back), then no dialog, search, page or row of A is carried to B | P2 | ui | [tech roles/staff screens][adm-t-rsui] |

## Rename

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-101 | Given A, when `PUT /admin/clinics/{A}` with `"  New name  "`, then 200 `ClinicDetails` with `New name` | P0 | api | [tech API][adm-t-api] |
| ADM-102 | Given a rename to `"  "`, then 400 `nameRequired`; 256 chars → 200; 257 → `nameTooLong`; U+202E → `nameInvalid` | P1 | api | [tech API][adm-t-api] |
| ADM-103 | Given a rename to another clinic's name, then 200 (names need not be unique) | P2 | api | [business: rules][adm-b-rules] |
| ADM-104 | Given a suspended clinic, when renamed, then 200 | P2 | api | [business: rules][adm-b-rules] |
| ADM-105 | Given A renamed, then the list, the details and staff's `/auth/contexts` show the new name at once | P1 | api | [design D3][adm-d-d3] |
| ADM-106 | Given Rename opened, then the input holds the current name; Save → the toast «تم تغيير اسم العيادة» / "Clinic renamed" and the header shows the new name | P1 | e2e | [business: messages][adm-b-msg] |
| ADM-107 | Given Rename with a blank name, when saving, then «الاسم مطلوب.» on the input and no request | P1 | ui | [business: messages][adm-b-msg] |
| ADM-108 | Given the API answers `nameInvalid`, then the message is on the input | P2 | ui | [tech frontend][adm-t-fe] |
| ADM-109 | Given Rename saving, then the dialog can't be closed (Esc/backdrop) until the answer; a double click on Save sends one `PUT` | P1 | e2e | [business: screens][adm-b-screens] |
| ADM-110 | Given Rename cancelled with edited text, when reopened (also during the closing animation), then it shows the current name, not the cancelled text | P2 | ui | [tech frontend][adm-t-fe] |
| ADM-294 | Given a clinic created as «عيادة الأمل» and renamed by the super admin to «مستشفى النور», then its stored `SearchName` (read by SQL) is `SearchText.Fold` of the new name, `search=مستشفي النور` finds it and `search=عياده الامل` no longer does | P1 | api | [design D7](../../design/m1.7-shared-catalog.md#d7-search-and-the-tree) |

## Suspend and activate

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-111 | Given A active, when `POST …/{A}/suspend`, then 204 and A's status is `suspended` in the details and the list (and under `status=suspended`) | P0 | api | [tech API][adm-t-api] |
| ADM-112 | Given A suspended, when suspend again, then 204 and nothing changes (idempotent) | P1 | api | [business: rules][adm-b-rules] |
| ADM-113 | Given A suspended, when `activate` twice, then 204, 204 and A is `active` | P1 | api | [business: rules][adm-b-rules] |
| ADM-114 | Given A suspended then activated, then all its drugs, protocols, roles and staff are unchanged (data kept) | P0 | api | [business: rules][adm-b-rules] |
| ADM-115 | Given A suspended, then its roles and staff can still be listed, created, edited and removed (200/201/204) | P1 | api | [business: rules][adm-b-rules] |
| ADM-116 | Given A suspended, then its `staffCount` and owners in the details stay the same | P2 | api | [tech API][adm-t-api] |
| ADM-117 | Given A active, when clicking Disable («إيقاف»), then a confirm «إيقاف «A»؟» with «يفقد موظفوها الدخول بمجرد قيامهم بأي إجراء تالٍ، حتى من يعمل داخلها الآن. لا يُحذف شيء، ويمكنك تفعيلها من جديد في أي وقت.» opens with the focus on Cancel | P1 | ui | [business: messages][adm-b-msg] |
| ADM-118 | Given the Disable confirm just opened, when pressing Enter, then nothing is sent and the dialog closes | P1 | ui | [business: screens][adm-b-screens] |
| ADM-119 | Given the Disable confirm, when confirming, then the toast «تم إيقاف العيادة» / "Clinic disabled", the chip «موقوفة» / "Disabled", the Enable button and the disabled explanation «العيادة موقوفة: لا يستطيع موظفوها دخولها. فعّلها ليعود لهم الدخول.» / "The clinic is disabled: its staff can't enter it. Enable it to give them access again." show, and the list/filter show it disabled without a reload | P1 | e2e | [business: screens][adm-b-screens], [business: messages][adm-b-msg] |
| ADM-120 | Given A disabled, when clicking Enable («تفعيل»), then no confirm, one `activate`, the toast «تم تفعيل العيادة» / "Clinic enabled" and the chip "Active" | P1 | e2e | [business: screens][adm-b-screens] |
| ADM-121 | Given the Disable confirm, when double-clicking its confirm button, then one `suspend` request; a double click on Enable → one `activate` | P1 | e2e | [business: screens][adm-b-screens] |
| ADM-122 | Given a double click on the Disable (or Delete) button that opens a dialog, then the dialog may open and close again on the backdrop, and nothing is sent (accepted) | P2 | e2e | [tech edge cases][adm-t-edge] |

## Soft delete

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-123 | Given A, when `DELETE /admin/clinics/{A}`, then 204, A is gone from the list (every filter and search) and `GET …/{A}` → 404 `notFound` | P0 | api | [business: rules][adm-b-rules] |
| ADM-124 | Given A deleted, when `DELETE` again, then 404 `notFound` | P1 | api | [business: rules][adm-b-rules] |
| ADM-125 | Given A deleted, then every other admin route on A (PUT, suspend, activate, roles and staff GET/POST/PUT/DELETE) → 404 `notFound` | P0 | api | [tech API][adm-t-api] |
| ADM-126 | Given A deleted at a fixed time, then all its rows (drugs, protocols, roles, staff) still exist, `DeletedAt` = that time and `Status` is unchanged (a suspended A stays `suspended`) | P0 | api | [design D4][adm-d-d4] |
| ADM-127 | Given A deleted, then A leaves `/auth/contexts` of its staff, and `POST /auth/context` into A → 403 `noAccess` (also when A was suspended: never `clinicSuspended`) | P0 | api | [business: rules][adm-b-rules] |
| ADM-128 | Given O is owner of A and B, when A is deleted, then O's user and B are untouched and O still works in B | P0 | api | [business: rules][adm-b-rules] |
| ADM-129 | Given the Delete button, then the dialog shows «حذف هذه العيادة؟», the explanation, «للتأكيد، اكتب اسم العيادة:» with the name once in bold without quotes, and under the input «اكتب الاسم تمامًا كما يظهر» | P1 | ui | [business: messages][adm-b-msg] |
| ADM-130 | Given the delete dialog, then the Delete button stays disabled until the typed name equals the clinic name; a wrong case ("demo clinic" for "Demo clinic") keeps it disabled | P0 | ui | [business: screens][adm-b-screens] |
| ADM-131 | Given name `"Two  spaces​zw"`, when typing `"Two   spaceszw "`, then Delete is enabled (white space runs, trailing spaces and invisible format characters ignored); `"two spaceszw"` keeps it disabled | P1 | ui | [tech frontend][adm-t-fe] |
| ADM-132 | Given a name stored in NFC and typed in NFD (decomposed accents), then Delete is enabled | P2 | unit | [tech frontend][adm-t-fe] |
| ADM-133 | Given an Arabic clinic name typed exactly in the Arabic UI, then Delete is enabled | P1 | ui | [business: screens][adm-b-screens] |
| ADM-134 | Given the name typed, when confirming, then one `DELETE`, the list as it was left (search/page) opens with the toast «تم حذف «اسم العيادة»» / "Clinic “…” deleted", the row never shows (not even briefly), and no request for the deleted clinic's details follows | P1 | e2e | [business: messages][adm-b-msg] |
| ADM-135 | Given the name typed, when double-clicking Delete, then one `DELETE` and one toast | P1 | e2e | [business: screens][adm-b-screens] |
| ADM-136 | Given A deleted, when opening its URL, then "Clinic not found" | P1 | e2e | [business: screens][adm-b-screens] |

## Template clinic protections and the default catalog link

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-137 | Given T, when listing with any search (incl. its stored name) and any status, then T never appears | P0 | api | [business: scenarios][adm-b-scen] |
| ADM-138 | Given T's id, when GET, PUT (rename), suspend, activate or DELETE, then 404 `notFound` and T is unchanged | P0 | api | [business: rules][adm-b-rules] |
| ADM-139 | Given T's id, when calling its roles and staff routes (GET/POST/PUT/DELETE), then 404 `notFound` | P0 | api | [business: rules][adm-b-rules] |
| ADM-140 | Given an unknown, deleted or template clinic id with a malformed JSON body on `POST …/roles`, then 404 `notFound` (not 400: the clinic is checked first) | P2 | api | [tech roles/staff][adm-t-rs] |
| ADM-141 | Given `/admin/clinics/{T}` in the browser, then "Clinic not found" | P1 | e2e | [business: screens][adm-b-screens] |
| ADM-142 | Given SA on `/admin`, when clicking "Edit template clinic" (also double-click), then one context switch, the template's drugs page opens with the template banner (AUTH-180's text, ar and en) | P1 | e2e | [business: screens][adm-b-screens] |
| ADM-293 | Given the super admin in the template, then shared drugs show read-only there (no ✎/🗑) and with no «مشترك» chip (M1.7 review R2; they are edited from «الأدوية» in the admin area) | P1 | e2e | [design § 8](../../design/m1.7-shared-catalog.md#8-edge-cases-decided-here), [contract M1.7 review R2](../../design/m1.7-review-contract.md) |

## Roles: API

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-143 | Given A with Owner, Assistant, Doctor and Viewer, when `GET …/{A}/roles`, then Owner first, then Assistant, Doctor, Viewer (by name, then id) | P1 | api | [business: roles][adm-b-roles] |
| ADM-144 | Given the Owner role, then `isOwner` true and `permissions` = all 11 catalog keys in catalog order (no rows stored) | P1 | api | [tech roles/staff][adm-t-rs] |
| ADM-145 | Given a role held by 1 active and 2 inactive staff, then its `staffCount` is 3 | P1 | api | [business: roles][adm-b-roles] |
| ADM-146 | Given a role row with a key no longer in the catalog (set in the database), then the list leaves it out of `permissions` | P2 | api | [tech roles/staff][adm-t-rs] |
| ADM-147 | Given `{name:"  Editors  ", permissions:["drugs.update"]}`, when `POST …/roles`, then 201, `Location: …/clinics/{A}/roles`, name `Editors`, `permissions` `[drugs.list, drugs.details, drugs.update]` | P0 | api | [business: roles][adm-b-roles] |
| ADM-148 | Given `["protocols.update"]`, then the saved role has `protocols.list`, `protocols.details`, `protocols.update`, `drugs.list` | P1 | api | [business: screens][adm-b-screens] |
| ADM-149 | Given `["prescriptions.create"]` → `drugs.list` added; `["protocols.create"]` → `protocols.list` and `drugs.list` added; `["drugs.delete"]` → `drugs.details`, `drugs.list` added | P1 | api | [access: permissions][adm-a-perms] |
| ADM-150 | Given `permissions: []`, then 201, a role that grants nothing | P1 | api | [business: roles][adm-b-roles] |
| ADM-151 | Given a staff member holding only a role with no permissions, when they log in, then `/me` permissions `[]` and `GET /drugs` → 403 `forbidden` | P1 | api | [business: roles][adm-b-roles] |
| ADM-152 | Given the body has no `permissions`, then 400 `invalidRequest` (create and update; a role is never emptied by mistake) | P1 | api | [tech roles/staff][adm-t-rs] |
| ADM-153 | Given `["nope.x"]`, then 400 `unknownPermission` field `permissions` «إحدى الصلاحيات غير موجودة.»; with two unknown keys → still one error | P1 | api | [business: messages][adm-b-msg] |
| ADM-154 | Given `permissions: ["drugs.list", "drugs.list"]`, when `POST …/roles`, then 201 and the key is stored once | P2 | api | [tech roles/staff][adm-t-rs] |
| ADM-155 | Given a role name `"  "`, then 400 `nameRequired`; a NUL or U+202E → `nameInvalid` | P1 | api | [business: roles][adm-b-roles] |
| ADM-156 | Given a role name of exactly 100 characters, then 201; 101 → 400 `nameTooLong` | P1 | api | [business: roles][adm-b-roles] |
| ADM-157 | Given an Arabic role name «قراءة فقط», then 201 stored as typed | P1 | api | [tech testing notes][adm-t-test] |
| ADM-158 | Given a blank name and an unknown key, then both errors, `nameRequired` first | P2 | api | [tech roles/staff][adm-t-rs] |
| ADM-159 | Given "Editors" exists, when creating `" Editors"`, `EDITORS` or `"editors "`, then 409 `roleNameTaken` «يوجد دور آخر في هذه العيادة بنفس الاسم.» | P1 | api | [business: roles][adm-b-roles] |
| ADM-160 | Given the Owner role, when creating `owner` or `OWNER`, then 409 `roleNameTaken` | P1 | api | [business: roles][adm-b-roles] |
| ADM-161 | Given "Editors" exists in clinic B only, when creating "Editors" in A, then 201 (unique per clinic) | P1 | api | [business: roles][adm-b-roles] |
| ADM-162 | Given the role Doctor, when `PUT` with name `Doctor Plus` and `["protocols.update"]`, then 200 with the new name and exactly the closed set (old keys removed) | P0 | api | [business: scenarios][adm-b-scen] |
| ADM-163 | Given the role Doctor, when renamed to `doctor` (its own name, other case), then 200 | P1 | api | [tech roles/staff][adm-t-rs] |
| ADM-164 | Given Doctor and Editors, when renaming Doctor to `editors`, then 409 `roleNameTaken` and Doctor unchanged | P1 | api | [business: roles][adm-b-roles] |
| ADM-165 | Given the Owner role, when `PUT` (any valid body), then 409 `roleLocked`; a `PUT` with a blank name → 400 `nameRequired` first | P0 | api | [business: roles][adm-b-roles] |
| ADM-166 | Given the Owner role, when `DELETE`, then 409 `roleLocked` «لا يمكن تعديل دور «المالك» أو حذفه.» (en "The Owner role can't be changed or deleted.") and it stays | P0 | api | [business: messages][adm-b-msg] |
| ADM-167 | Given an unknown role id, when `PUT` or `DELETE`, then 404 `notFound` | P1 | api | [tech roles/staff][adm-t-rs] |
| ADM-168 | Given an unused role, when `DELETE`, then 204 and it's gone from the list; `DELETE` again → 404 | P0 | api | [business: scenarios][adm-b-scen] |
| ADM-169 | Given a role held by an active staff member, when `DELETE`, then 409 `roleInUse` «هذا الدور ممنوح لموظفين. أزِل هذا الدور من موظفيه أولًا.» | P0 | api | [business: roles][adm-b-roles] |
| ADM-170 | Given a role held only by an inactive staff member, when `DELETE`, then 409 `roleInUse` | P1 | api | [business: roles][adm-b-roles] |
| ADM-171 | Given a role renamed, then `GET …/staff` shows the new name in its holders' roles at once | P1 | api | [business: screens][adm-b-screens] |
| ADM-172 | Given a `PUT` with the same name and permissions, then 200 and the role's `UpdatedAt` doesn't move | P2 | api | [tech roles/staff][adm-t-rs] |

## Roles: screen

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-173 | Given the Roles tab, then the Owner role is first, shown «المالك» (en "Owner") with the chip «مقفل» / "Locked", no edit or delete button, and the line «كل الصلاحيات دائمًا. لا يمكن تعديل هذا الدور أو حذفه.» | P1 | ui | [business: roles][adm-b-roles] |
| ADM-174 | Given Doctor (11), Assistant (9), a 6-key role and an empty role, then the summaries «كل الصلاحيات» / "All permissions", «9 صلاحيات: الأدوية، البروتوكولات، الروشتة», «6 صلاحيات: الأدوية، البروتوكولات», «بلا صلاحيات» / "No permissions"; also «صلاحية واحدة: …», «صلاحيتان: …», «11 صلاحية: …» | P1 | ui | [business: screens][adm-b-screens] |
| ADM-175 | Given each role, then the staff column shows every holder, active or not | P1 | ui | [business: screens][adm-b-screens] |
| ADM-176 | Given a role held by 3 staff, then its Delete is disabled (still focusable) and its tooltip «ممنوح لـ 3 موظفين. أزِل هذا الدور من موظفيه أولًا.» / "Held by 3 staff members. Take it away from them first." (on hover, or at once on a phone tap); held by 1 → «ممنوح لموظف واحد. …» | P1 | ui | [business: screens][adm-b-screens] |
| ADM-177 | Given an unused role, when Delete, then the confirm «حذف الدور «X»؟ لا يمكن التراجع عن ذلك. لا يمكن حذف دور ممنوح لموظفين: أزِل هذا الدور من موظفيه أولًا.» opens with the focus on Cancel | P1 | ui | [business: messages][adm-b-msg] |
| ADM-178 | Given the delete confirm, when confirming (double click), then one `DELETE`, the toast «تم حذف الدور «X»» and the row is gone | P1 | e2e | [business: messages][adm-b-msg] |
| ADM-179 | Given "New role", then the dialog shows the name (max 100), the sections «الأدوية والبروتوكولات» (Drugs, Protocols) and «الروشتة», 11 checkboxes with their translated labels, and «المختار: 0 من 11.» | P1 | ui | [business: screens][adm-b-screens] |
| ADM-180 | Given the picker, when ticking «تعديل البروتوكولات» / "Edit protocols", then «فتح بروتوكول», «عرض قائمة البروتوكولات والبحث فيها», «عرض قائمة الأدوية والبحث فيها» are ticked and locked, each with the ticked permissions that directly require it: «فتح بروتوكول» and «عرض قائمة الأدوية والبحث فيها» show «مطلوبة لـ: تعديل البروتوكولات», «عرض قائمة البروتوكولات والبحث فيها» shows «مطلوبة لـ: فتح بروتوكول»; the count is 4 of 11 | P0 | ui | [business: screens][adm-b-screens], [tech roles/staff screens][adm-t-rsui] |
| ADM-181 | Given a locked (required) box, when clicking it or pressing Space on it, then it stays ticked | P1 | ui | [business: screens][adm-b-screens] |
| ADM-182 | Given «تعديل البروتوكولات» ticked (its 3 requirements locked), when it is unticked, then the 3 requirements stay ticked: «فتح بروتوكول» and «عرض قائمة الأدوية والبحث فيها» unlocked, «عرض قائمة البروتوكولات والبحث فيها» still locked by «فتح بروتوكول» (its direct requirer, still ticked); the count reads 3 of 11 | P1 | ui | [business: screens][adm-b-screens] |
| ADM-183 | Given "Edit drugs" and "Delete drugs" ticked, then "Open a drug" shows "Needed by: Edit drugs, Delete drugs"; unticking both unlocks it | P2 | ui | [tech roles/staff screens][adm-t-rsui] |
| ADM-184 | Given the requirement rules, then `withRequirements`/`toggle`/`requiredBy` give the same closure as the server's `WithRequirements` for every catalog key | P1 | unit | [tech roles/staff screens][adm-t-rsui] |
| ADM-185 | Given a new role named "Editors" with Edit protocols, when Save is double-clicked, then one `POST`, the toast «تم إنشاء الدور «Editors»» and the row after Owner in name order | P0 | e2e | [business: messages][adm-b-msg] |
| ADM-186 | Given a blank name, when saving, then «الاسم مطلوب.» on the name and no request | P1 | ui | [business: messages][adm-b-msg] |
| ADM-187 | Given the API answers `roleNameTaken` (e.g. " doctor "), then «يوجد دور آخر في هذه العيادة بنفس الاسم.» on the name input with the focus there | P1 | ui | [business: messages][adm-b-msg] |
| ADM-188 | Given the API answers `unknownPermission` or `roleLocked`, then a toast with the message and the dialog stays open | P2 | ui | [tech roles/staff screens][adm-t-rsui] |
| ADM-189 | Given Edit on a role, then the title «تعديل الدور «X»» / "Edit the role “X”", the current name and keys ticked; Save → «تم حفظ الدور «X»» | P1 | e2e | [business: messages][adm-b-msg] |
| ADM-190 | Given a role is renamed, then the Staff tab's chips show the new name without a reload | P1 | e2e | [business: screens][adm-b-screens] |
| ADM-191 | Given the permission catalog is loading or failed, then the editor shows a spinner, or "Couldn't load" with Retry | P2 | ui | [tech roles/staff screens][adm-t-rsui] |
| ADM-192 | Given a role holding a key the loaded catalog doesn't know, when saved unchanged, or in a trial clinic's words also after a press, then the key is still sent | P2 | ui | [tech roles/staff screens][adm-t-rsui] |
| ADM-193 | Given the editor saving, then it can't be closed until the answer | P2 | ui | [tech roles/staff screens][adm-t-rsui] |
| ADM-194 | Given a phone (375 px), then the role editor is full screen, only its content scrolls and Save/Cancel stay visible | P2 | ui+e2e | [tech roles/staff screens][adm-t-rsui] |
| ADM-195 | Given the Roles tab request fails, then «تعذّر تحميل البيانات.» with Retry | P2 | ui | [business: messages][adm-b-msg] |

## Staff: API

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-196 | Given A with active and inactive staff, when `GET …/{A}/staff`, then all of them by full name (then id), each with `phone` E.164, `isActive`, roles Owner first then by name | P1 | api | [business: staff][adm-b-staff] |
| ADM-197 | Given 4 staff, when `pageSize=2&page=2`, then 2 items and `totalCount` 4; `pageSize=1000` → 100 | P1 | api | [tech roles/staff][adm-t-rs] |
| ADM-198 | Given "Dev Owner" and "Dev Assistant", when `search=DEV`, then both (name contains, case-insensitive); `search=owner` → Dev Owner | P1 | api | [business: staff][adm-b-staff] |
| ADM-199 | Given staff `+201000000003`, when `search=01000000003` (local), then that staff member | P0 | api | [business: staff][adm-b-staff] |
| ADM-200 | Given staff `+201000000002`, when `search=٠١٠٠٠٠٠٠٠٠٢` (Arabic-Indic digits), then that staff member | P0 | api | [business: screens][adm-b-screens] |
| ADM-201 | Given staff `+201000000003`, when `search` is `+201000000003`, `00201000000003`, `1000000003` or `(010) 0000-0003`, then that staff member | P1 | api | [tech roles/staff][adm-t-rs] |
| ADM-202 | Given staff `+201000000002` and `+201000000003`, when `search=+2010000000` or `0100000000`, then both | P2 | api | [tech roles/staff][adm-t-rs] |
| ADM-203 | Given `search=+20 0100…` (trunk 0 after the country code), then no match (documented) | P2 | api | [tech roles/staff][adm-t-rs] |
| ADM-204 | Given `search=dev%00`, then the NUL is dropped (both devs) | P2 | api | [tech testing notes][adm-t-test] |
| ADM-205 | Given a phone that is staff in B only, when searching it in A, then no result (A's staff only) | P0 | api | [business: rules][adm-b-rules] |
| ADM-289 | Given staff «مُنَى عليّ», «أحمد إبراهيم» and «فاطمة الزهراء», when `search=مني علي`, `ابراهيم` and `فاطمه`, then each is found (diacritics, hamza, ى ↔ ي, ة ↔ ه folded on the name; the phone-digit search is unchanged: ADM-199 to ADM-203) | P1 | api | [business: staff][adm-b-staff] |
| ADM-206 | Given a new phone `01000000031`, name "New Person" and the Assistant id, when `POST …/staff`, then 201, `Location: …/clinics/{A}/staff`, phone `+201000000031`, active, roles [Assistant], one new user | P0 | api | [business: staff][adm-b-staff] |
| ADM-286 | Given a new staff phone `0223456780` (a landline), when `POST …/staff`, then 201 and the phone is `+20223456780` (landlines accepted for now: AUTH-016) | P2 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| ADM-207 | Given the new staff member, when they log in, then they enter A with the Assistant's 9 permissions | P0 | api | [business: staff][adm-b-staff] |
| ADM-208 | Given S (staff of B as "Sara B"), when added to A as "Sara A", then 201 with S's `userId` (no new user) and S's name in B stays "Sara B" | P0 | api | [business: staff][adm-b-staff] |
| ADM-209 | Given SA's phone, when added as staff of A, then 201 and SA keeps the platform context | P2 | api | [tech edge cases][adm-t-edge] |
| ADM-210 | Given S is active staff of A, when adding S's phone (any format) to A, then 409 `staffExists` «هذا الرقم مسجّل بالفعل كموظف في هذه العيادة.» | P0 | api | [business: staff][adm-b-staff] |
| ADM-211 | Given S is inactive staff of A, when adding S's phone to A, then 409 `staffExists` | P1 | api | [business: staff][adm-b-staff] |
| ADM-212 | Given phone `123`, then 400 `invalidPhone` field `phone` | P1 | api | [business: staff][adm-b-staff] |
| ADM-213 | Given a blank `fullName`, then 400 `nameRequired` field `fullName`; 256 chars → 201; 257 → `nameTooLong`; NUL or U+202E → `nameInvalid` | P1 | api | [business: staff][adm-b-staff] |
| ADM-214 | Given `roleIds: []` or no `roleIds`, then 400 `rolesRequired` field `roleIds` «اختر دورًا واحدًا على الأقل.» | P1 | api | [business: staff][adm-b-staff] |
| ADM-215 | Given `roleIds` with the Assistant id twice, then 201 with one role | P2 | api | [tech roles/staff][adm-t-rs] |
| ADM-216 | Given an unknown role id, or a role id of clinic B, then 400 `roleNotFound` field `roleIds` «أحد الأدوار لم يعد موجودًا.» and nothing written | P0 | api | [business: staff][adm-b-staff] |
| ADM-217 | Given S's phone (already staff) and a bad role id, then 400 `roleNotFound` (checked before the 409 `staffExists`) | P2 | api | [tech roles/staff][adm-t-rs] |
| ADM-218 | Given a non-number in `roleIds`, then 400 `invalidRequest` | P2 | api | [tech testing notes][adm-t-test] |
| ADM-219 | Given phone `123`, blank name and `[]`, then `invalidPhone`, `nameRequired`, `rolesRequired` in that order | P2 | api | [tech roles/staff][adm-t-rs] |
| ADM-220 | Given a new phone with a bad role id (or `staffExists`), then no user row is created | P1 | api | [tech roles/staff][adm-t-rs] |
| ADM-221 | Given S in A, when `PUT` with a new name, `isActive:false` and roles [Assistant, Editors], then 200 with all three changed; S's name in B unchanged | P0 | api | [business: staff][adm-b-staff] |
| ADM-222 | Given a `PUT` without `isActive`, then 400 `invalidRequest` (never "deactivate") | P1 | api | [tech roles/staff][adm-t-rs] |
| ADM-223 | Given a `PUT` that also sends a `phone`, then the phone is unchanged | P2 | api | [business: staff][adm-b-staff] |
| ADM-224 | Given a `PUT` with a role id of B, then 400 `roleNotFound` | P1 | api | [tech roles/staff][adm-t-rs] |
| ADM-225 | Given an unknown staff id, when `PUT` or `DELETE`, then 404 `notFound`; `DELETE` twice → 204 then 404 | P1 | api | [tech roles/staff][adm-t-rs] |
| ADM-226 | Given S in A and B, when removed from A, then 204, S's staff row in A is gone, S's user and S's membership in B stay | P0 | api | [business: staff][adm-b-staff] |
| ADM-227 | Given S removed from A, when added again, then 201 with a new staff id; S's old token → 403 `noAccess` until a refresh, then 200 in A | P1 | api | [tech roles/staff][adm-t-rs] |
| ADM-228 | Given a staff change (add, deactivate, remove), then the clinic's `staffCount`, `owners` and each role's `staffCount` reflect it at once | P1 | api | [business: screens][adm-b-screens] |
| ADM-295 | Given a staff member «أحمد إبراهيم» renamed to «مُنَى عليّ» (`PUT …/staff/{id}`), then the stored `SearchName` is `SearchText.Fold` of the new name, `search=مني علي` finds them and `search=ابراهيم` no longer does (the phone search unchanged) | P1 | api | [design D7](../../design/m1.7-shared-catalog.md#d7-search-and-the-tree) |

## Staff: the last active owner

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-229 | Given O is A's only active owner, when `PUT` with `isActive:false`, then 409 `lastOwner` and O stays active | P0 | api | [business: staff][adm-b-staff] |
| ADM-230 | Given O is A's only active owner, when `DELETE`, then 409 `lastOwner` and O stays | P0 | api | [business: staff][adm-b-staff] |
| ADM-231 | Given O is A's only active owner, when `PUT` with roles [Doctor] (Owner taken away), then 409 `lastOwner` | P0 | api | [business: staff][adm-b-staff] |
| ADM-232 | Given O is the only active owner, when `PUT` with roles [Owner, Doctor], then 200 (still an Owner), roles Owner first | P1 | api | [tech testing notes][adm-t-test] |
| ADM-233 | Given O active owner and P inactive owner, when removing or deactivating O, then 409 `lastOwner` (an inactive owner doesn't count) | P0 | api | [business: staff][adm-b-staff] |
| ADM-234 | Given O and P both active owners, when deactivating P → 200; or removing P → 204; or taking Owner from P → 200 | P0 | api | [business: staff][adm-b-staff] |
| ADM-235 | Given O active owner and P inactive owner, when removing P, then 204 (changes to someone who isn't an active owner never answer `lastOwner`) | P2 | api | [tech roles/staff][adm-t-rs] |

## Staff: screen

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-236 | Given the Staff tab, then each row shows the name, the phone LTR (also in Arabic), role chips (the Owner role filled, shown «المالك» / "Owner") and «نشط» / «غير نشط» | P1 | ui | [business: screens][adm-b-screens] |
| ADM-237 | Given 1, 2, 3, 11 staff, then the subtitle «موظف واحد», «موظفان», «3 موظفين», «11 موظفًا» / "1 staff member", "3 staff members" | P2 | ui | [business: screens][adm-b-screens] |
| ADM-238 | Given a search with 3 matches, then the subtitle shows «3 نتائج» / "3 results" instead of the staff count | P2 | ui | [business: screens][adm-b-screens] |
| ADM-239 | Given a search with no match ("zzz"), then «لا يوجد موظفون مطابقون للبحث.» / "No staff members match your search." | P1 | ui | [business: messages][adm-b-msg] |
| ADM-240 | Given a clinic with no staff rows (made in the database), then «لا يوجد موظفون بعد — أضف الأشخاص برقم الموبايل واختر أدوارهم.» | P2 | ui | [business: messages][adm-b-msg] |
| ADM-241 | Given typing «٠١٠٠٠٠٠٠٠٠٢» in the search box (Arabic UI), then Dev Owner is listed | P1 | e2e | [business: screens][adm-b-screens] |
| ADM-242 | Given page 3 of a search, when changing the search, then the first page of the new search is asked in its first request; a page past the end moves to the last page (never "no match" meanwhile) | P2 | ui | [tech roles/staff screens][adm-t-rsui] |
| ADM-291 | Given the Staff tab (Arabic and English UI, 1280 and 375 px), when typing «ابراهيم» in the search, then «أحمد إبراهيم» is listed | P2 | e2e | [business: staff][adm-b-staff] |
| ADM-243 | Given the Staff tab, then rows per page offer 10 / 20 / 50 (default 20), and changing it shows the first page | P2 | ui | [tech roles/staff screens][adm-t-rsui] |
| ADM-244 | Given "Add staff member", then the dialog has the phone (LTR, hint "For example 01001234567…", an existing account is reused), full name, and a role checkbox per role (the Owner role shown «المالك» / "Owner", with «كل الصلاحيات») | P2 | ui | [tech roles/staff screens][adm-t-rsui] |
| ADM-245 | Given the add dialog submitted empty, then «رقم الموبايل مطلوب.», «الاسم مطلوب.», «اختر دورًا واحدًا على الأقل.» under their inputs, the focus on the phone, no request | P1 | ui | [business: messages][adm-b-msg] |
| ADM-246 | Given the API answers `staffExists`, then «هذا الرقم مسجّل بالفعل كموظف في هذه العيادة.» under the phone with the focus there | P1 | ui | [business: screens][adm-b-screens] |
| ADM-247 | Given the API answers `invalidPhone`, then «أدخل رقم موبايل صحيحًا.» under the phone | P1 | ui | [business: messages][adm-b-msg] |
| ADM-248 | Given the API answers `rolesRequired` or `roleNotFound`, then the message is under the roles (boxes `aria-invalid`, first box focused) | P2 | ui | [tech roles/staff screens][adm-t-rsui] |
| ADM-249 | Given a valid add (double click on Add), then one `POST`, the toast «تمت إضافة «الاسم»», the row in the list, and without a reload the staff count, the Roles tab's counts, the Overview's active staff and the clinics list's staff count update | P1 | e2e | [business: screens][adm-b-screens] |
| ADM-250 | Given Edit on a staff member, then the title «تعديل «الاسم»», the phone shown disabled with «لا يمكن تغيير الرقم. لاستخدام رقم آخر، أزل هذا الموظف ثم أضفه من جديد.», the name hint «الاسم المستخدم في هذه العيادة فقط.», the Active switch with «يستطيع دخول العيادة.» / «لا يستطيع دخول العيادة حتى يُفعَّل من جديد. تبقى أدواره محفوظة.» | P2 | ui | [tech roles/staff screens][adm-t-rsui] |
| ADM-251 | Given Edit, when switching Active off and saving, then the toast «تم حفظ «الاسم»», the status «غير نشط» and the roles kept | P1 | e2e | [business: staff][adm-b-staff] |
| ADM-252 | Given Remove, then the confirm «إزالة «الاسم» من العيادة؟ يفقد الدخول إلى هذه العيادة بمجرد قيامه بأي إجراء تالٍ. يبقى حسابه وعياداته الأخرى كما هي، ويمكنك إضافته من جديد لاحقًا.» with the focus on Cancel | P1 | ui | [business: messages][adm-b-msg] |
| ADM-253 | Given the remove confirm, when confirming (double click), then one `DELETE`, the toast «تمت إزالة «الاسم»» and the row gone | P1 | e2e | [business: messages][adm-b-msg] |
| ADM-254 | Given the only active owner, when removing or deactivating them in the UI, then the toast «يجب أن يبقى للعيادة موظف نشط واحد على الأقل له دور «المالك».» with the hint «أعطِ دور «المالك» لموظف نشط آخر أولًا، ثم حاول مرة أخرى.» (en "The clinic must keep at least one active staff member with the Owner role." + "Give the Owner role to another active staff member first, then try again."), shown ~8 s | P1 | e2e | [business: messages][adm-b-msg] |
| ADM-255 | Given a phone (375 px), then the phone sits under the name (below `sm`), the status too (below `md`), long role names wrap inside their chip, and no horizontal scroll | P2 | e2e | [tech roles/staff screens][adm-t-rsui] |
| ADM-256 | Given the Staff tab request fails, then «تعذّر تحميل البيانات.» with Retry | P2 | ui | [business: messages][adm-b-msg] |
| ADM-292 | Given the staff editor saving (e.g. adding a staff member while the `POST` is held), then it can't be closed until the answer: Esc and a backdrop click do nothing, «إلغاء» / "Cancel" is disabled, and the typed name is kept | P2 | ui | [tech roles/staff screens][adm-t-rsui] |

## Owner label and refused role names

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-257 | Given the Roles tab, then the Owner role (`isOwner`) shows «المالك» in Arabic and "Owner" in English; the API still returns the stored name `Owner` | P1 | ui+e2e | [business: roles][adm-b-roles] |
| ADM-258 | Given the Staff tab in Arabic, then the Owner chip shows «المالك» | P1 | ui | [business: roles][adm-b-roles] |
| ADM-259 | Given the staff editor in Arabic, then the Owner role choice shows «المالك» | P1 | ui | [business: roles][adm-b-roles] |
| ADM-260 | Given Doctor, Assistant and a custom «قراءة فقط», then they show exactly as stored in both languages | P1 | ui | [business: roles][adm-b-roles] |
| ADM-261 | Given a role with `isOwner:false` named "Owner" (database edit) and the real Owner role, then only the `isOwner` role gets the label (by flag, not name) | P2 | ui | [business: roles][adm-b-roles] |
| ADM-262 | Given A, when creating a role «المالك» (or `" المالك "`), then 409 `roleNameTaken` and no role is created | P1 | api | [business: roles][adm-b-roles] |
| ADM-263 | Given a custom role, when renaming it to «المالك» or `OWNER`, then 409 `roleNameTaken` and the role unchanged | P1 | api | [business: roles][adm-b-roles] |
| ADM-264 | Given the role editor, when saving «المالك», then «يوجد دور آخر في هذه العيادة بنفس الاسم.» on the name input | P2 | ui | [business: roles][adm-b-roles] |
| ADM-265 | Given A, when creating a role named «المالك» with an RLM (U+200F) or a zero-width space inside, «المـالك» (tatweel), «المالِك» (kasra), «المٰلك» (superscript alef) or "Owner" with a zero-width space after "Ow", then 409 `roleNameTaken` | P1 | api | [tech roles/staff screens][adm-t-rsui] |
| ADM-266 | Given A, when creating «مالك», "Owners" or "The Owner", then 201 (only the two labels are refused) | P2 | api | [tech roles/staff screens][adm-t-rsui] |
| ADM-267 | Given a role name "Owner" whose "O" is the Cyrillic U+041E, when created, then 201 (look-alike letters of another script pass: accepted limit) | P2 | api | [tech roles/staff screens][adm-t-rsui] |
| ADM-268 | Given `RoleRules.IsOwnerLabel`, then true for "Owner", " owner ", «المالك», «المالك» + RLM, «المـالك», «المالِك», «المٰلك», and false for «مالك», "Owners" | P1 | unit | [tech roles/staff screens][adm-t-rsui] |
| ADM-269 | Given a custom role already stored as «المالك» (made in the database), when it is saved again under that name, then 409 `roleNameTaken` (it must be renamed) | P2 | api | [tech roles/staff screens][adm-t-rsui] |

## After an admin change (re-added, re-enabled)

The lockout itself (next request refused, the lost-clinic messages, login refusals) is in ACC and AUTH.

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-270 | Given S removed from A while working in it, when SA adds S again, then A shows again in S's «تبديل العيادة» list (the picker loads the contexts fresh) and S enters it | P1 | e2e | [business: staff][adm-b-staff] |
| ADM-271 | Given A disabled then enabled again, when S logs in, then S enters A with all its data as before | P1 | e2e | [business: rules][adm-b-rules] |

## Stale data, another window, double clicks

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-272 | Given A's Overview open, when A is deleted in another window and SA clicks Rename-Save, Disable-confirm, Enable or Delete, then the toast «هذا العنصر لم يعد موجودًا.» and the page shows "Clinic not found" | P1 | e2e | [business: screens][adm-b-screens] |
| ADM-273 | Given A's Roles tab open, when A is deleted in another window and SA saves a new role, then the notFound toast and "Clinic not found" | P1 | e2e | [business: screens][adm-b-screens] |
| ADM-274 | Given A's Staff tab open, when A is deleted elsewhere and the list reloads (search/page change), then "Clinic not found" | P2 | ui | [tech roles/staff screens][adm-t-rsui] |
| ADM-275 | Given a role's editor open, when the role is deleted in another window and SA saves, then «هذا العنصر لم يعد موجودًا.», the dialog closes, the list no longer shows it | P1 | e2e | [business: screens][adm-b-screens] |
| ADM-276 | Given a staff editor open, when that person is removed in another window and SA saves, then the notFound toast, the dialog closes, the list reloads | P1 | ui | [business: screens][adm-b-screens] |
| ADM-277 | Given an unused role shown with Delete enabled, when it is given to someone in another window and SA deletes it, then the `roleInUse` toast and the list reloads with the new count | P2 | ui | [tech roles/staff screens][adm-t-rsui] |
| ADM-278 | Given a role ticked in the staff editor, when that role is deleted in another window and SA saves, then `roleNotFound` on the roles and the roles reload (the deleted role no longer offered) | P2 | ui | [tech roles/staff screens][adm-t-rsui] |
| ADM-279 | Given the clinics list was left for A's page, when A is renamed/disabled there and SA goes Back, then the list shows the new state at once (never the old row first) | P1 | e2e | [tech frontend][adm-t-fe] |
| ADM-280 | Given a staff change in A, when SA goes to the clinics list, then A's active staff count is already updated | P2 | e2e | [tech roles/staff screens][adm-t-rsui] |
| ADM-281 | Given the clinics list open, when a clinic changes in another window, then the list shows the change once it is opened again (data older than 30 s is reloaded on navigation), not when the tab gets the focus back | P2 | e2e | [tech frontend][adm-t-fe] |

## Errors, languages, layout

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ADM-282 | Given the Arabic UI, then every admin page (list, create, clinic tabs with the print template tab, `/admin/drugs`, `/admin/categories`, dialogs) is RTL (`dir="rtl"`, `lang="ar"`), has no English UI string (the designer's own Latin excepted: X, Y, A5, A4, ISO, JavaScript), and phones stay LTR | P1 | e2e | [tech frontend][adm-t-fe], [design D9](../../design/m1.7-shared-catalog.md#d9-frontend) |
| ADM-283 | Given a phone (375 px) in both languages, then the clinics list, create page, clinic tabs (the print template tab showing its desktop-only message), `/admin/drugs`, `/admin/categories` and their dialogs have no horizontal scroll and the dialogs/toasts with a 157-character name wrap | P1 | e2e | [tech testing notes][adm-t-test], [design D9](../../design/m1.7-shared-catalog.md#d9-frontend) |
| ADM-284 | Given the "Disabled" chip and button, then their colour is `#b45309` (≈ 5:1 contrast on white) | P2 | ui | [tech frontend][adm-t-fe] |

[adm-b-users]: ../../features/platform-admin/business.md#المستخدمون
[adm-b-screens]: ../../features/platform-admin/business.md#الشاشات-m154m155
[adm-b-scen]: ../../features/platform-admin/business.md#سيناريوهات-الاستخدام
[adm-b-rules]: ../../features/platform-admin/business.md#القواعد-التشغيلية
[adm-b-roles]: ../../features/platform-admin/business.md#الأدوار
[adm-b-staff]: ../../features/platform-admin/business.md#الموظفون
[adm-b-msg]: ../../features/platform-admin/business.md#الرسائل-التي-تظهر-للمستخدم
[adm-t-api]: ../../features/platform-admin/tech.md#api
[adm-t-rs]: ../../features/platform-admin/tech.md#roles-and-staff-m153
[adm-t-prov]: ../../features/platform-admin/tech.md#provisioning
[adm-t-fe]: ../../features/platform-admin/tech.md#frontend
[adm-t-rsui]: ../../features/platform-admin/tech.md#roles-and-staff-screens-m155
[adm-t-edge]: ../../features/platform-admin/tech.md#edge-cases--limitations
[adm-t-test]: ../../features/platform-admin/tech.md#testing-notes
[adm-d-d1]: ../../design/m1.5-platform-admin.md#d1-admin-authorization-a-platformadmin-policy-not-permissions
[adm-d-d4]: ../../design/m1.5-platform-admin.md#d4-clinic-soft-delete--a-deletedat-column-users-decision
[adm-d-d5]: ../../design/m1.5-platform-admin.md#d5-provisioning-iclinicprovisioner--ordered-iclinicseeders
[adm-d-api]: ../../design/m1.5-platform-admin.md#6-api-apiv1admin-policy-platformadmin
[adm-d-err]: ../../design/m1.5-platform-admin.md#7-errors-new
[adm-d-d3]: ../../design/m1.5-platform-admin.md#d3-cache-invalidation-after-commit-ipostcommitactions
[adm-d-goal]: ../../design/m1.5-platform-admin.md#1-goal
[adm-a-rules]: ../../features/access/business.md#القواعد-التشغيلية
[adm-a-msg]: ../../features/access/business.md#الرسائل-التي-تظهر-للمستخدم
[adm-a-perms]: ../../features/access/business.md#الصلاحيات
[adm-o-rules]: ../../business/overview.md#قواعد-عامة
