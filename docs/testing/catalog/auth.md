# AUTH — Login, OTP, sessions, contexts

Sources: [auth business](../../features/auth/business.md), [auth tech](../../features/auth/tech.md),
[business overview § قواعد عامة](../../business/overview.md#قواعد-عامة), [tech overview § Data fetching](../../tech/overview.md#data-fetching).

## OTP mode, display banner, startup configuration

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| AUTH-001 | Given no token, when `GET /auth/otp/mode`, then 200 `{ mode: "Display" }` | P1 | api | [auth tech § API](../../features/auth/tech.md#api) |
| AUTH-002 | Given display mode, when the login page opens (before any code is requested), then the banner shows «وضع عرض الكود: يظهر الكود هنا بدل إرساله برسالة SMS (للتطوير فقط).» (en "OTP display mode: codes are shown here instead of being sent by SMS (development only).") | P1 | ui+e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-003 | Given display mode, when the user is on the code step, then the banner is still visible | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-004 | Given display mode, when a code is requested, then the code appears in an alert «الكود الخاص بك:» + the 6 digits, is filled in and submitted automatically (no typing) | P0 | e2e | [auth § السيناريوهات](../../features/auth/business.md#سيناريوهات-الاستخدام) |
| AUTH-005 | Given `Otp:Mode = Sms`, when the API starts, then startup is refused (no SMS sender exists) | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-006 | Given `Otp:Mode = Display` in a non-Development environment, when the API starts, then it starts and logs a startup warning | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-007 | Given a JWT signing key or an `Otp:HashKey` shorter than 32 bytes, or a missing issuer/audience, when the API starts, then startup is refused | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-008 | Given an invalid phone in `Platform:SuperAdminPhones`, when the API starts, then startup fails with an error naming the setting | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-009 | Given out-of-range OTP numbers or token/session lifetimes in config, when the API starts, then startup is refused | P2 | api | [tech overview § Runtime](../../tech/overview.md#runtime-architecture) |

## Requesting a code

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| AUTH-010 | Given a valid local phone `01001234567`, when `POST /auth/otp/request`, then 200 `{ expiresInSeconds: 300, resendAfterSeconds: 60, devCode: <6 digits> }` | P0 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-011 | Given the international form `+201001234567`, when a code is requested, then 200; a code requested with `01001234567` verifies with `+201001234567` (same E.164 phone) | P1 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-012 | Given an invalid phone (empty, letters, too short `0100123`, too many digits `010012345678`), when a code is requested, then 400 `invalidPhone` with `errors[0].field = "phone"` and no code stored | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-013 | Given a body without `phone` (`{}`), when a code is requested, then 400 `invalidPhone` (`field: "phone"`) | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-014 | Given the phone typed as `010 0123 4567`, `010-0123-4567`, `0020 100 123 4567` or in Arabic-Indic digits «٠١٠٠١٢٣٤٥٦٧», when a code is requested, then 200 and the code belongs to `+201001234567` (verifying with `01001234567` works) | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-015 | Given a phone input longer than 40 characters, when a code is requested, then 400 `invalidPhone` | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-016 | Given a valid Egyptian landline (e.g. `0223456789`), when a code is requested, then 200: any valid number is accepted, landlines too (kept for now; a country-code phone input comes later). The owner and staff phones follow the same rule (ADM-285, ADM-286) | P2 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-017 | Given an invalid phone typed on the login page, when «إرسال الكود» is pressed, then «أدخل رقم موبايل صحيحًا.» (en "Enter a valid mobile number.") shows and the page stays on the phone step | P1 | ui+e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-018 | Given the phone input (or, on the code step, the code input) empty, then «إرسال الكود» («دخول») is disabled and no request is sent | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-019 | Given a valid phone that belongs to no user, when a code is requested, then 200 with the same response shape as a known phone (`devCode` included) and no `Users` row is created | P0 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-020 | Given a code requested 20 s ago, when another is requested for the same phone, then 429 `tooManyRequests` with `Retry-After: 40` (whole seconds until 60 s after the last code) | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-021 | Given a code requested 59 s ago, when another is requested, then 429 (`Retry-After: 1`); at exactly 60 s, then 200 | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-022 | Given 5 codes requested for one phone within the last hour (each ≥ 60 s apart, the oldest 50 min ago), when a 6th is requested, then 429 `tooManyRequests` with `Retry-After: 600` (until the oldest code turns an hour old) | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-023 | Given 5 codes in the last hour, when the oldest is exactly an hour old, then a new request answers 200 (the hour counts codes created less than an hour ago) | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-024 | Given phone A is rate-limited, when phone B requests a code, then 200 (limits are per phone) | P1 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-025 | Given a request refused with 429, when the previous code is verified, then it still works (the refused request stored no new code) | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-026 | Given 8 parallel requests for one phone, when they complete, then exactly 1×200 and 7×429 | P1 | api | [auth tech § Testing notes](../../features/auth/tech.md#testing-notes) |
| AUTH-027 | Given codes older than a day exist, when any code is requested, then they are deleted from `OtpCodes` | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-028 | Given a code was requested, when `OtpCodes` is read, then only an HMAC hash is stored (no plain code), with `ExpiresAt = now + 5 min` | P2 | api | [auth tech § Data model](../../features/auth/tech.md#data-model) |
| AUTH-029 | Given an `IOtpSender` that throws, when a code is requested, then 500 `unexpected` and no code is stored | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-030 | Given the request answers 429, when shown on the login page, then «طلبات أكواد كثيرة. انتظر قليلًا ثم حاول مرة أخرى.» (en "Too many codes requested. Wait a little and try again.") | P1 | ui+e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-031 | Given a code was sent, when the code step shows, then the resend button counts down «كود جديد بعد: {{count}} ث» from `resendAfterSeconds` and becomes «إرسال كود جديد» at 0 (at once when `resendAfterSeconds` is 0); pressing it requests a new code | P1 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-032 | Given the code step, when «تغيير الرقم» is pressed, then the phone step shows again with the typed number kept | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-033 | Given the code step, then it shows «كود لمرة واحدة للرقم» with the phone | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-034 | Given the phone step, then the input shows the hint «مثال: 01001234567» | P2 | ui | [auth § السيناريوهات](../../features/auth/business.md#سيناريوهات-الاستخدام) |
| AUTH-035 | Given the phone step, when «إرسال الكود» is double-clicked, then exactly one `POST /auth/otp/request` is sent | P1 | e2e | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |

## Verifying the code

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| AUTH-036 | Given a staff member active in exactly one active clinic, when the right code is verified, then 200 `AuthResult { accessToken, expiresAt ≈ now+15 min, context: that clinic, contexts: [1] }` and the refresh cookie is set | P0 | api | [auth § السيناريوهات](../../features/auth/business.md#سيناريوهات-الاستخدام) |
| AUTH-037 | Given a user with several contexts, when the right code is verified, then 200 with `context: null`, every context listed, and an access token without `ctx`/`clinic_id` | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-038 | Given a successful verify, then the cookie is `clinichub_refresh; HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth` with `Expires` = now + 30 days | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-039 | Given a super admin, when the right code is verified, then the cookie/session expires in 12 h (even before a context is chosen) | P1 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-040 | Given a clinic context token, then its claims are `sub`, `sid`, `ctx = clinic`, `clinic_id`, `staff_id` and no `super_admin` | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-041 | Given a platform context token, then it has `ctx = platform`, `super_admin = "true"` and no `clinic_id`/`staff_id` | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-042 | Given the super admin's template context token, then it has `ctx = clinic`, `clinic_id` = the template and no `staff_id` | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-043 | Given any issued access token, then it is HS256 with the configured issuer/audience and expires 15 min after issue | P2 | unit | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-044 | Given a wrong code, when verified, then 400 `invalidCode` and the code's `Attempts` becomes 1 (kept after the failed request) | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-045 | Given 4 wrong tries (each `invalidCode`), when a 5th wrong code is sent, then 400 `tooManyAttempts` | P0 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-046 | Given a code killed by 5 wrong tries, when the right code is sent, then 400 `tooManyAttempts`; a newly requested code works | P0 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-047 | Given 8 parallel wrong guesses on one code, when they complete, then `Attempts` never exceeds the maximum (5) | P2 | api | [auth tech § Testing notes](../../features/auth/tech.md#testing-notes) |
| AUTH-048 | Given a code requested 4 min 59 s ago, when the right code is verified, then 200 | P0 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-049 | Given a code requested exactly 5 min ago (or more), when the right code is verified, then 400 `codeExpired` | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-050 | Given an expired code whose attempts are used up, when verified, then `tooManyAttempts` (attempts are checked before expiry) | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-051 | Given a code already used for a login, when it is verified again, then 400 `invalidCode` | P0 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-052 | Given no code was ever requested for the phone, when a code is verified, then 400 `invalidCode` | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-053 | Given a code was requested, when verify is sent with an empty code, letters, or 5 or 7 digits, then 400 `invalidCode` and a try is counted (`Attempts` 1) | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-054 | Given the right code typed with spaces (`123 456`), when verified, then it is accepted | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-055 | Given code A then a newer code B for the same phone, when A is verified, then 400 `invalidCode`; B then succeeds | P0 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-056 | Given the right code typed in Arabic-Indic digits (e.g. «١٢٣٤٥٦»), when verified, then it is accepted | P1 | api+ui | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-057 | Given an invalid phone, when `POST /auth/otp/verify`, then 400 `invalidPhone` (`field: "phone"`) | P1 | api | [auth tech § API](../../features/auth/tech.md#api) |
| AUTH-058 | Given a phone with no user, when the right code is verified, then 403 `noAccess`, no `Set-Cookie`, no session row, and the code stays consumed (verifying it again → `invalidCode`) | P0 | api | [auth § المستخدمون](../../features/auth/business.md#المستخدمون) |
| AUTH-059 | Given a phone with no user, when it logs in, then no `Users` row is created (login never creates users) | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-060 | Given a staff member deactivated in their only clinic A (active, not deleted), when the right code is verified, then 403 `staffInactive` with `clinicNames: ["A"]`, no session and no cookie | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-061 | Given an active staff member whose only clinic A is suspended, when the right code is verified, then 403 `clinicSuspended` with `clinicNames: ["A"]`, no session and no cookie | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-062 | Given a staff member whose only clinic is deleted (also when it was suspended first), when the right code is verified, then 403 `noAccess` without `clinicNames` (the deletion is never revealed) | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-063 | Given a user removed from their only clinic, when the right code is verified, then 403 `noAccess` without `clinicNames` | P0 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-064 | Given active staff in suspended clinic A and deactivated staff in active clinic B, when the right code is verified, then 403 `clinicSuspended` with `clinicNames: ["A"]` only (suspended wins; B is not named) | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-065 | Given staff deactivated **in** a suspended clinic A (and nothing else), when the right code is verified, then 403 `clinicSuspended` with `clinicNames: ["A"]` (the suspension wins) | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-066 | Given active staff of two suspended clinics "Beta" and "Alpha", when the right code is verified, then 403 `clinicSuspended` with `clinicNames: ["Alpha", "Beta"]` (every clinic with the reason, by name) | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-067 | Given deactivated staff in two active clinics B and A, when the right code is verified, then 403 `staffInactive` with `clinicNames: ["A", "B"]` | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-068 | Given staff of two suspended clinics both named "Same", when the right code is verified, then `clinicNames: ["Same"]` (each name once) | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-069 | Given suspended clinics "beta", "Alpha" and «النور», when the right code is verified, then `clinicNames` is in ordinal order: `["Alpha", "beta", "النور"]` | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-070 | Given deactivated staff in active clinic A and staff of deleted clinic B (or removed from B), when the right code is verified, then 403 `staffInactive` with `clinicNames: ["A"]` (B never mentioned) | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-071 | Given staff of deleted clinic A and removed from clinic B, when the right code is verified, then 403 `noAccess` | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-072 | Given active staff in clinic A and staff in suspended clinic B, when the right code is verified, then 200 with context A chosen automatically and B absent from `contexts` | P0 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-073 | Given a deactivated staff member, or staff whose only clinic is suspended, when a **wrong** code is verified, then 400 `invalidCode` (the reason is revealed only after a correct code) | P0 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-074 | Given verify answers 403 `noAccess`, then the login page shows «هذا الرقم ليس له صلاحية دخول. اطلب من عيادتك إضافتك.» (en "This number has no access. Ask your clinic to add you.") | P0 | ui+e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-075 | Given verify answers `staffInactive` naming one clinic A, then the login page shows «تم إيقاف حسابك في «A». تواصل مع مالك العيادة.» (en "Your account in “A” is deactivated. Ask the clinic owner.") | P0 | ui+e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-076 | Given `staffInactive` naming two clinics A and B, then «تم إيقاف حسابك في العيادتين «A» و«B». تواصل مع مالك كل عيادة.» (en "Your accounts in “A” and “B” are deactivated. Ask the clinic owners.") | P1 | ui | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-077 | Given `staffInactive` naming three clinics, then «تم إيقاف حسابك في العيادات «A» و«B» و«C». تواصل مع مالك كل عيادة.» (en "Your accounts in “A”, “B”, and “C” are deactivated. Ask the clinic owners.") | P1 | ui | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-078 | Given verify answers `clinicSuspended` naming one clinic A, then the login page shows «العيادة «A» موقوفة.» (en "“A” is disabled.") | P0 | ui+e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-079 | Given `clinicSuspended` naming two clinics, then «العيادتان «A» و«B» موقوفتان.» (en "“A” and “B” are disabled.") | P1 | ui | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-080 | Given `clinicSuspended` naming three clinics (or more), then «العيادات «A» و«B» و«C» موقوفة.» (en "“A”, “B”, and “C” are disabled.") | P1 | ui | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-081 | Given a wrong code, then the login page shows «الكود غير صحيح. راجعه وحاول مرة أخرى.» (en "Wrong code. Check it and try again.") | P1 | ui+e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-082 | Given an expired code, then the login page shows «انتهت صلاحية هذا الكود. اطلب كودًا جديدًا.» (en "This code has expired. Ask for a new one.") | P1 | ui | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-083 | Given 5 wrong tries, then the login page shows «محاولات خاطئة كثيرة. اطلب كودًا جديدًا.» (en "Too many wrong tries. Ask for a new code.") | P1 | ui | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-084 | Given a super admin with no clinic membership, when the right code is verified, then `context: null` and `contexts` = the template (`isTemplate: true`, `roles: []`) and `{ type: "platform" }` | P0 | api | [auth § المستخدمون](../../features/auth/business.md#المستخدمون) |
| AUTH-085 | Given a super admin who is also staff of a clinic, when they log in, then contexts = that clinic + template + platform and the session lasts 12 h in every context | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-086 | Given a successful verify, then the user's `LastLoginAt` is set to now | P2 | api | [auth tech § Data model](../../features/auth/tech.md#data-model) |
| AUTH-087 | Given sessions that ended more than a week ago, when anyone verifies a code, then those sessions are deleted (one that ended exactly 7 days ago is kept) | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-088 | Given the code step, when «دخول» is double-clicked, then exactly one verify is sent | P1 | e2e | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| AUTH-089 | Given a staff member of one clinic, when they log in in the browser, then they land on `/` (prescription) with the clinic name in the app bar | P0 | e2e | [auth § السيناريوهات](../../features/auth/business.md#سيناريوهات-الاستخدام) |
| AUTH-090 | Given a user with several places, when they log in in the browser, then «اختر العيادة» opens | P0 | e2e | [auth § السيناريوهات](../../features/auth/business.md#سيناريوهات-الاستخدام) |
| AUTH-091 | Given the login and picker pages at 375 px in Arabic, then they fit without horizontal scroll and the language menu is available | P2 | e2e | [auth tech § Frontend](../../features/auth/tech.md#frontend) |

## Access token validation

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| AUTH-092 | Given no `Authorization` header, when any authenticated route (`/drugs`, `/me`, `/auth/contexts`) is called, then 401 `unauthorized` | P0 | api | [auth tech § API](../../features/auth/tech.md#api) |
| AUTH-093 | Given a garbage bearer token, when a protected route is called, then 401 `unauthorized` | P1 | api | [auth tech § Testing notes](../../features/auth/tech.md#testing-notes) |
| AUTH-094 | Given a token signed with another key, or with `alg: none`, when a protected route is called, then 401 | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-095 | Given a token with a wrong issuer or audience, when a protected route is called, then 401 | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-096 | Given an access token 15 min + 31 s old (past the 30 s clock skew), then 401; at 15 min + 29 s, then accepted | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-097 | Given a valid token of a user that no longer exists, when `GET /me` or `GET /auth/contexts`, then 401 `unauthorized` | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |

## Session lifetime and refresh

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| AUTH-098 | Given a live session cookie, when `POST /auth/refresh`, then 200 `AuthResult` with the same context, a new access token, and a rotated cookie (new value) | P0 | api | [auth tech § API](../../features/auth/tech.md#api) |
| AUTH-099 | Given a staff session last used 29 days 23 h ago, when refreshed, then 200 and the expiry slides to now + 30 days | P1 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-100 | Given a staff session unused for 30 days (exactly, or more), when refreshed, then 401 `unauthorized` and the cookie is cleared | P0 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-101 | Given a super admin session unused for 12 h (exactly, or more; any context: platform, template, or a clinic as staff), when refreshed, then 401; at 11 h 59 min it slides | P0 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-102 | Given no refresh cookie, when `POST /auth/refresh`, then 401 `unauthorized` | P1 | api | [auth tech § API](../../features/auth/tech.md#api) |
| AUTH-103 | Given an unknown cookie value, when refreshed, then 401 and the cookie is cleared | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-104 | Given a cookie rotated less than 30 s ago (29 s) by another call, when the old value is refreshed, then 409 `conflict`, no tokens, and the cookie is **not** cleared | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-105 | Given a cookie rotated 30 s ago (exactly, or more), when the old value is refreshed, then 401 | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-106 | Given an old cookie was reused (409 or 401), when the current cookie is refreshed, then 200 (no reuse detection: the session is not revoked) | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-107 | Given 6 parallel refreshes with one cookie, then 1×200 + 5×409, no response clears the cookie, and the winner's cookie works | P1 | api | [auth tech § Testing notes](../../features/auth/tech.md#testing-notes) |
| AUTH-108 | Given a logged-out (revoked) session's cookie, when refreshed, then 401 and the cookie is cleared | P1 | api | [auth tech § API](../../features/auth/tech.md#api) |
| AUTH-109 | Given a session in clinic A that the user lost while ≥ 2 contexts remain, when refreshed, then 200 with `context: null` | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-110 | Given a session in clinic A that the user lost while exactly one context remains, when refreshed, then 200 with that context chosen | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-111 | Given a session whose user has no context left, when refreshed, then 401 `noContexts`, the session is revoked (a later refresh → 401 `unauthorized`) and the cookie cleared | P0 | api | [auth tech § API](../../features/auth/tech.md#api) |
| AUTH-112 | Given a super admin removed from `Platform:SuperAdminPhones` and the API restarted, then the user loses `IsSuperAdmin`, their sessions are revoked, and a refresh answers 401 (not `noContexts`) | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-113 | Given a logout racing a refresh on the same session, when both complete (10 runs), then the session is always revoked | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |

## Contexts and the clinic picker

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| AUTH-114 | Given a staff token, when `GET /auth/contexts`, then the active memberships in active, non-template, non-deleted clinics, by clinic name, each `{ type: "clinic", clinicId, clinicName, isTemplate: false, roles }` | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-115 | Given a super admin token, when `GET /auth/contexts`, then their clinics, then the template, then `{ type: "platform" }` | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-116 | Given memberships in a suspended clinic, a deleted clinic and as deactivated staff, when `GET /auth/contexts`, then none of them is listed | P0 | api | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-117 | Given no token, when `GET /auth/contexts`, then 401 | P1 | api | [auth tech § API](../../features/auth/tech.md#api) |
| AUTH-118 | Given the picker, then the platform admin is first, then the clinics and the template in the API's order, and the current one is marked «الحالي» | P1 | ui+e2e | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-119 | Given the picker, then the template shows as «العيادة النموذجية» with «الأدوية والبروتوكولات الافتراضية للعيادات الجديدة» and the platform as «إدارة المنصة» with «العيادات وإعدادات المنصة كلها» | P2 | ui | [auth § المستخدمون](../../features/auth/business.md#المستخدمون) |
| AUTH-120 | Given the picker, then its title is «اختر العيادة» and subtitle «اختر المكان الذي تريد العمل فيه الآن.» | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-121 | Given the picker, when a clinic is picked, then `POST /auth/context` is sent and that clinic's `/` opens with its name in the app bar | P0 | e2e | [auth § السيناريوهات](../../features/auth/business.md#سيناريوهات-الاستخدام) |
| AUTH-122 | Given a super admin on the picker, when «إدارة المنصة» is picked, then `/admin` opens | P1 | e2e | [auth § السيناريوهات](../../features/auth/business.md#سيناريوهات-الاستخدام) |
| AUTH-123 | Given a super admin on the picker, when «العيادة النموذجية» is picked, then `/` opens with the template banner (AUTH-180's text, ar and en) | P1 | e2e | [auth § السيناريوهات](../../features/auth/business.md#سيناريوهات-الاستخدام) |
| AUTH-124 | Given the picker, when the current context is picked, then its home opens without calling `/auth/context` | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-125 | Given the picker with a context set, then «رجوع» (Back) and «تسجيل الخروج» are shown; without a context only «تسجيل الخروج» | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-126 | Given a session with no context available, when the picker opens, then «لا توجد عيادة متاحة لرقمك.» (en "No clinic is available for your number.") | P1 | ui | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-127 | Given a clinic was lost or given since the last refresh, when the picker opens, then it shows a spinner, loads `GET /auth/contexts` fresh and lists the current state | P1 | ui+e2e | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-128 | Given `GET /auth/contexts` fails, when the picker opens, then it lists the session's contexts | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-129 | Given the picker lists clinic A, suspended meanwhile, when A is picked, then «العيادة «A» موقوفة.» (en "“A” is disabled.") and the user stays on the picker | P1 | ui+e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-130 | Given the picker lists a clinic deleted (or the user removed from it) meanwhile, when it is picked, then «هذا الرقم ليس له صلاحية دخول. اطلب من عيادتك إضافتك.» | P1 | ui | [access § الرسائل](../../features/access/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-131 | Given the picker lists clinic A where the user was deactivated meanwhile, when A is picked, then «تم إيقاف حسابك في «A». تواصل مع مالك العيادة.» and the user stays on the picker | P1 | ui+e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-132 | Given the picker, when a clinic is double-clicked, then exactly one `POST /auth/context` is sent | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |

## Switching context (API)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| AUTH-133 | Given a staff access token and the session's current cookie, when `POST /auth/context { type: "clinic", clinicId }` for a membership, then 200 `AuthResult` in that clinic, cookie rotated, and a later refresh keeps that clinic | P0 | api | [auth tech § API](../../features/auth/tech.md#api) |
| AUTH-134 | Given a no-context token (several contexts), when switching to a clinic, then 200 (any context's token may switch) | P1 | api | [auth tech § API](../../features/auth/tech.md#api) |
| AUTH-135 | Given a super admin, when switching to `{ type: "platform" }`, then 200 with a platform token | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-136 | Given a super admin, when switching to the template clinic, then 200 with a template context (`isTemplate: true`) | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-137 | Given a staff member (not super admin), when switching to `platform`, then 403 `noAccess` | P0 | api | [auth tech § Testing notes](../../features/auth/tech.md#testing-notes) |
| AUTH-138 | Given a staff member, when switching to the template clinic, then 403 `noAccess` | P0 | api | [clinic-scoping § القواعد](../../features/clinic-scoping/business.md#القواعد-التشغيلية) |
| AUTH-139 | Given an existing clinic the user is not staff of, when switching to it, then 403 `noAccess` | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-140 | Given a clinic id that doesn't exist, when switching to it, then 403 `noAccess` | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-141 | Given the user's clinic A was suspended, when switching to it, then 403 `clinicSuspended` with `clinicNames: ["A"]` (the picked clinic) and the cookie kept | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-142 | Given the user's clinic was deleted (whatever its status), when switching to it, then 403 `noAccess` without `clinicNames` | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-143 | Given the user was deactivated in active clinic A, when switching to it, then 403 `staffInactive` with `clinicNames: ["A"]` | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-144 | Given the user's staff row is deactivated in clinic A, which is also suspended, when switching to it, then 403 `clinicSuspended` with `clinicNames: ["A"]` | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-145 | Given a body with an unknown `type`, or `type: "clinic"` without `clinicId`, when switching, then 403 `noAccess` | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-146 | Given a refused switch (403), when the session is refreshed, then it is still in its previous context (a switch writes only on success) | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-147 | Given only an access token (no cookie), when switching, then 401 and no `Set-Cookie` | P0 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-148 | Given a live token and **another live session's** cookie, when switching, then 401 and that cookie is kept (still refreshes) | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-149 | Given a cookie rotated less than 30 s ago, when switching with the old value, then 409 | P2 | api | [auth tech § API](../../features/auth/tech.md#api) |
| AUTH-150 | Given a logged-out session's access token and that same session's cookie (or an unknown cookie), when switching, then 401 and the cookie is cleared | P1 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-151 | Given a logged-out session's access token and the cookie of a **new live session** (logout in one tab, login again in another, then the stale tab switches), when switching, then 401 and the live cookie is **not** cleared (it still refreshes) | P0 | api+e2e | [auth tech § Backend](../../features/auth/tech.md#backend) |

## Logout

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| AUTH-152 | Given a live session, when `POST /auth/logout` with its cookie, then 204, the session is revoked, the cookie cleared, and a refresh with it → 401 | P0 | api | [auth tech § API](../../features/auth/tech.md#api) |
| AUTH-153 | Given no cookie, when `POST /auth/logout`, then 204 (always succeeds) | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-154 | Given a cookie rotated less than 30 s ago, when logging out with the old value, then the session is revoked | P2 | api | [auth tech § Backend](../../features/auth/tech.md#backend) |
| AUTH-155 | Given a logout, when the old access token is used within 15 min, then catalog requests still succeed (documented limit); after it expires, 401 | P2 | api | [auth tech § Edge cases](../../features/auth/tech.md#edge-cases--limitations) |
| AUTH-156 | Given a logged-in user, when «تسجيل الخروج» is chosen in the account menu, then `/login` opens, and opening `/drugs` afterwards redirects to `/login` | P0 | e2e | [auth § السيناريوهات](../../features/auth/business.md#سيناريوهات-الاستخدام) |
| AUTH-157 | Given the API is unreachable, when the user logs out, then they stay logged in and see an error | P1 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-158 | Given a refresh in flight, when the user logs out, then the logout waits for it and the user stays logged out | P2 | unit | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-159 | Given two tabs, when one logs out, then the other keeps working until its next refresh, which opens `/login` without a message | P1 | e2e | [auth § ما لا تدعمه](../../features/auth/business.md#ما-لا-تدعمه-الميزة-حاليًا) |

## Staying logged in, routes, tokens in the browser

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| AUTH-160 | Given a logged-in user in a clinic, when the page is reloaded (or the browser closed and reopened), then they stay logged in in the same clinic | P0 | e2e | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-161 | Given a logged-in tab, when a new tab of the app opens, then it is logged in (shared cookie) | P1 | e2e | [auth tech § Edge cases](../../features/auth/tech.md#edge-cases--limitations) |
| AUTH-162 | Given a logged-in user, then `localStorage` holds only `language` and `prescription.lines.*` and no token is in `localStorage`/`sessionStorage` | P1 | e2e | [tech overview § Browser storage](../../tech/overview.md#browser-storage) |
| AUTH-163 | Given an expired access token, when a request answers 401, then the SPA refreshes once and retries it transparently (the user sees the data) | P0 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-164 | Given several requests answer 401 at once, then one shared refresh is made and each request is retried once | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-165 | Given a refresh answers 409, then the SPA retries it once | P2 | unit | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-166 | Given an auth call stalls, then it times out after 15 s and later auth calls still run | P2 | unit | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-167 | Given a deployment over HTTPS (not localhost), when a logged-in user reloads, then they stay logged in; over plain http they must log in again | P1 | manual | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-168 | Given an anonymous user, when any app route (`/`, `/drugs`, `/protocols/1`, `/admin`, `/select-clinic`) opens, then `/login` | P0 | e2e | [auth § السيناريوهات](../../features/auth/business.md#سيناريوهات-الاستخدام) |
| AUTH-169 | Given an anonymous user opened `/drugs`, when the login lands in a clinic, then `/drugs` opens (with its query string; the home `/` never opens in between) | P1 | ui+e2e | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-170 | Given an anonymous user opened `/drugs`, when the login lands on the picker (several contexts), or opened `/admin…`, then the remembered page is not reopened (the context's home instead) | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-171 | Given a clinic context, when `/admin` (or `/admin/clinics/new`, `/admin/clinics/{id}`) opens, then `/` and no admin page or admin request shows; given the platform context, when `/drugs` opens, then `/admin`; given no context, when `/` opens, then `/select-clinic` | P0 | e2e | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-172 | Given a logged-in user, when `/login` opens, then their context's home opens (`/`, `/admin` or `/select-clinic`) | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |

## Offline start

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| AUTH-173 | Given a logged-in user and an unreachable API, when the page loads, then «تعذّر الاتصال بالخادم. تحقّق من الاتصال.» with «إعادة المحاولة» shows instead of the login page | P0 | e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-174 | Given the offline screen, when the API is back and «إعادة المحاولة» is pressed, then the session is restored in the same clinic without logging in | P0 | e2e | [auth § القواعد](../../features/auth/business.md#القواعد-التشغيلية) |
| AUTH-175 | Given the refresh answers 5xx at page load, then the offline screen shows (not the login page) and the cookie is kept | P1 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-176 | Given the API becomes unreachable mid-session, when an action fails, then the action shows its own error and the user stays logged in | P1 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |

## App bar, account menu, template clinic

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| AUTH-177 | Given a clinic context, then the clinic name is always in the app bar (the template as «العيادة النموذجية») | P0 | e2e | [auth § السيناريوهات](../../features/auth/business.md#سيناريوهات-الاستخدام) |
| AUTH-178 | Given the account menu, then it shows the staff name and phone, «تبديل العيادة» only when there are several contexts, and «تسجيل الخروج» | P1 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-179 | Given a clinic page with state (e.g. a search typed), when the context switches, then the page re-mounts (state reset) | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-180 | Given a super admin in the template clinic, then the banner «أنت تعدّل العيادة النموذجية. التغييرات تُنسخ إلى العيادات التي تُنشأ لاحقًا، وليس إلى العيادات الحالية.» (en "You are editing the template clinic. Changes are copied to clinics created later, not to existing ones.") shows with «العودة إلى إدارة المنصة», which switches to the platform and opens `/admin` | P1 | e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-181 | Given a super admin in the template clinic, when they add and edit an own drug (with a category) and a protocol, then it works as in any clinic; shared drugs are read-only there (CAT-021, ADM-293) | P1 | e2e | [auth § السيناريوهات](../../features/auth/business.md#سيناريوهات-الاستخدام), [design § 8](../../design/m1.7-shared-catalog.md#8-edge-cases-decided-here) |

## Losing the context mid-session

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| AUTH-182 | Given a user working in clinic A with ≥ 2 other places, when the admin deactivates them in A and they act, then «لم تعد لديك صلاحية دخول «A». اختر أين تريد المتابعة.» and the picker opens | P0 | e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-183 | Given a user in clinic A with exactly one other clinic B, when they lose A and act, then «لم تعد لديك صلاحية دخول «A». أنت الآن في «B».» and B's `/` opens | P0 | e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-184 | Given a user in clinic A with no other place, when they lose A and act, then «لم تعد لديك صلاحية دخول «A» ولا أي عيادة أخرى.» and `/login` opens | P0 | e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-185 | Given the user's clinic is **suspended** while they work in it, when they act, then the clinic-lost message for their case shows and neither «هذه العيادة موقوفة.» (en "This clinic is disabled.") nor «العيادة «A» موقوفة.» shows | P1 | ui+e2e | [access § القواعد](../../features/access/business.md#القواعد-التشغيلية) |
| AUTH-186 | Given the user's clinic is **deleted** while they work in it, when they act, then the clinic-lost message for their case shows | P1 | ui+e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-187 | Given the user is **removed** from their clinic while working in it, when they act, then the clinic-lost message for their case shows | P1 | ui+e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-188 | Given the user loses the clinic, when the failing request had its own error toast, then that toast is dismissed and only the clinic-lost message shows | P1 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-189 | Given a save is sent just after the clinic was lost, then it is not replayed in the clinic the user is moved to (nothing is written anywhere) | P0 | ui+api | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-190 | Given the user was removed and re-added to the same clinic (new staff record), when a request answers 403 `noAccess`, then the SPA refreshes and replays it once and it succeeds silently (a save too) | P1 | ui+e2e | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-191 | Given a 403 `noAccess` and the refresh fails (API unreachable), then it is handled like `forbidden`: one toast of its own code «هذا الرقم ليس له صلاحية دخول. اطلب من عيادتك إضافتك.» (en "This number has no access. Ask your clinic to add you."), `/me` reloaded, the user stays logged in on the page | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-192 | Given the user lost the clinic while the tab was in the background, when the tab gets the focus back, then `/me` reloads and the clinic-lost flow runs (message + move) | P1 | e2e | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-193 | Given the user lost the clinic, when they reload the page instead of acting, then the routes follow the refresh (picker / other clinic / login) without a message | P2 | e2e | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-194 | Given tab 1 switched the session to clinic B, when tab 2 (still on A) sends a request that needs a refresh, then it fails instead of being replayed in B, and no clinic-lost message shows | P1 | ui+e2e | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-195 | Given a 403 that belongs to a context already left, then it is ignored (no toast, no navigation) | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-196 | Given a super admin on the platform whose phone was removed from the settings (API restarted), when they act, then «لم تعد لديك صلاحية دخول «إدارة المنصة». سجّل الدخول من جديد للمتابعة.» and `/login` | P1 | ui+api | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |

## Several tabs

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| AUTH-197 | Given two tabs in clinic A, when tab 1 switches to B, then tab 2's next refresh moves it to B (context is per session) and it never shows A's data under B's name | P1 | e2e | [auth tech § Edge cases](../../features/auth/tech.md#edge-cases--limitations) |
| AUTH-198 | Given two tabs refreshing at the same moment (localhost, Web Locks), then neither is logged out and both keep working | P2 | e2e | [auth tech § Edge cases](../../features/auth/tech.md#edge-cases--limitations) |
| AUTH-199 | Given tab 1 left on the picker by user U1, when tab 2 logs out and logs in as user U2 and tab 1 then picks a clinic, then tab 1 shows «سجّل مستخدم آخر الدخول من تبويب آخر، وهذا التبويب يستخدم حسابه الآن.» (en "Another user signed in from another tab. This tab now uses that account."), opens U2's home (U2's clinic, `/admin` or the picker), sends the switch only once and shows no error toast | P1 | e2e | [auth § الرسائل](../../features/auth/business.md#الرسائل-التي-تظهر-للمستخدم) |
| AUTH-200 | Given the same stale tab, when «العودة إلى إدارة المنصة» or «تعديل العيادة النموذجية» is used, then the same toast and U2's home: the button itself neither opens `/admin` / `/drugs` nor shows an error | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-201 | Given another user signed in from another tab, then tab 1 never shows U1's data or `/me` (name, permissions) once it follows U2 (the query cache is cleared on a change of user) | P1 | ui+e2e | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-202 | Given tab 2 logged out and back in as the **same** user, when tab 1 picks a clinic, then the switch is retried after the refresh and succeeds (no other-user toast) | P2 | ui | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
| AUTH-203 | Given `switchSessionContext` gets 401 and the refresh returns a token of another `sub`, then it rejects with `OtherUserSignedInError`, calls the other-user handler once and doesn't post the switch again | P2 | unit | [auth tech § Frontend](../../features/auth/tech.md#frontend) |
