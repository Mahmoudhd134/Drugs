# TAPER — Tapering schedules

Sources: [tapering business](../../features/tapering/business.md), [tapering tech](../../features/tapering/tech.md),
`src/features/dosing/taper.ts`, `taperConfig.ts`

## Rules (API and parity fixture)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TAPER-001 | Given a drug default with 2 valid steps, when saved, then 201/200 and GET returns the same `taperSteps` (order, frequency, values) and `frequency`/`durationUnit` null | P0 | api | [tapering tech § API](../../features/tapering/tech.md#api) |
| TAPER-002 | Given 10 steps, when saved, then accepted | P0 | unit+api | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-003 | Given 11 steps, when saved, then 400 `invalidDosing`; the client marks `taperSteps` | P0 | unit+api | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-004 | Given 1 step (daily 4, 1 week), when saved, then it is stored as a plain dosing (`taperSteps:null`, `frequency:"daily"`, `frequencyValue:4`, `durationUnit:"weeks"`, `durationValue:1`) | P0 | unit+api | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-005 | Given 1 step with a step dose 2 and a dosing dose 1, when normalized, then the dosing dose becomes 2 | P2 | unit | [tapering tech § Backend](../../features/tapering/tech.md#backend-clinichubdomaincatalogdosingrulescs) |
| TAPER-006 | Given `taperSteps: []`, when saved, then treated as no schedule | P2 | unit+api | [tapering tech § Backend](../../features/tapering/tech.md#backend-clinichubdomaincatalogdosingrulescs) |
| TAPER-007 | Given steps and a dosing-level frequency/duration in the same request, when saved, then the steps are kept and the dosing's own frequency/duration are cleared | P1 | unit+api | [tapering tech § Backend](../../features/tapering/tech.md#backend-clinichubdomaincatalogdosingrulescs) |
| TAPER-008 | Given a step with frequency bedtime / asNeeded / custom, or none, then invalid | P0 | unit+api | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-009 | Given a step daily with 0 / 1 / 24 / 25, or every-hours with 0 / 1 / 72 / 73, then invalid / valid / valid / invalid | P1 | unit+api | [tapering tech § Backend](../../features/tapering/tech.md#backend-clinichubdomaincatalogdosingrulescs) |
| TAPER-010 | Given a step with period months (any step, incl. the last), then invalid | P1 | unit+api | [tapering § ما لا تدعمه](../../features/tapering/business.md#ما-لا-تدعمه-الميزة-حاليًا) |
| TAPER-011 | Given a step with days/weeks 0 / 1 / 365 / 366, or without a number, then invalid / valid / valid / invalid / invalid | P1 | unit+api | [tapering tech § Backend](../../features/tapering/tech.md#backend-clinichubdomaincatalogdosingrulescs) |
| TAPER-012 | Given a step without a period, then invalid | P1 | unit+api | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-013 | Given the last step continuous or until next visit, then valid | P0 | unit+api | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-014 | Given a non-last step continuous or until next visit, then invalid (`invalidDosing`; client field `taperSteps.<i>.durationUnit`) | P0 | unit+api | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-015 | Given a step dose 0 / -1 / 1000.5, then invalid; 0.5 / 1000, then valid | P1 | unit+api | [tapering tech § Backend](../../features/tapering/tech.md#backend-clinichubdomaincatalogdosingrulescs) |
| TAPER-016 | Given a protocol override with steps that have step doses but no unit (the unit comes from the drug), when saved, then accepted (the API accepts them on a drug default too, where they never show in the sentence) | P1 | api | [tapering tech § Backend](../../features/tapering/tech.md#backend-clinichubdomaincatalogdosingrulescs) |
| TAPER-017 | Given a step 1 dose 2 and a dosing dose 1, when normalized, then the dosing dose is 2 and step 1's dose is cleared | P1 | unit+api | [tapering tech § Backend](../../features/tapering/tech.md#backend-clinichubdomaincatalogdosingrulescs) |
| TAPER-018 | Given a later step whose dose equals the dosing dose, when normalized, then that step dose is cleared | P1 | unit+api | [tapering tech § Backend](../../features/tapering/tech.md#backend-clinichubdomaincatalogdosingrulescs) |
| TAPER-019 | Given step values that don't apply (every-hours with a duration value on continuous), when normalized, then they are dropped | P2 | unit | [tapering tech § Backend](../../features/tapering/tech.md#backend-clinichubdomaincatalogdosingrulescs) |
| TAPER-020 | Given a protocol override with steps over a drug default with a plain frequency, then the merged dosing uses the override steps (base frequency/duration dropped) | P0 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-021 | Given a drug default with steps and a protocol override with only a frequency (or only a duration), then the merged dosing has no steps and uses the override's frequency (or duration) | P1 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-022 | Given a drug default with steps and an override with only a dose or an eye, then the merged dosing keeps the drug's steps | P1 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-023 | Given a saved taper, when the drug is saved again without steps, then the taper is removed | P1 | api | [tapering tech § API](../../features/tapering/tech.md#api) |
| TAPER-024 | Given a prescription line stored before tapering existed (no `taperSteps`), when the page loads, then it shows as before | P2 | unit | [tapering tech § Edge](../../features/tapering/tech.md#edge-cases--limitations) |
| TAPER-080 | Given a taper whose step 1 has a dose but the dosing has no unit (e.g. `taperSteps: [{doseAmount: 2, daily 4, 1 week}, {daily 3, 1 week}]`, no `doseUnit`), when saved as a drug default or as a protocol line override, then 400 `invalidDosing` (step 1's dose becomes the dosing's dose, which needs its unit); the TypeScript rules refuse it too (parity fixture) | P1 | unit+api | [tapering tech § Backend](../../features/tapering/tech.md#backend-clinichubdomaincatalogdosingrulescs) |

## Sentence

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TAPER-025 | Given 2 drops, right eye, steps [daily 4, 1 week] then [dose 1, daily 3, 1 week], then «نقطتين في العين اليمنى 4 مرات يوميًا لمدة أسبوع، ثم نقطة واحدة 3 مرات يوميًا لمدة أسبوع، ثم يتوقف» | P0 | unit | [tapering § الهدف](../../features/tapering/business.md#الهدف) |
| TAPER-026 | Given 1 drop and steps without step doses [daily 4, 1 week], [daily 3, 1 week], then «نقطة واحدة 4 مرات يوميًا لمدة أسبوع، ثم 3 مرات يوميًا لمدة أسبوع، ثم يتوقف» (the dose is written once) | P0 | unit | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-027 | Given dose 2 drops and steps [–, daily 4, 1 w], [1, daily 3, 1 w], [–, daily 2, 1 w], then «نقطتين 4 مرات يوميًا لمدة أسبوع، ثم نقطة واحدة 3 مرات يوميًا لمدة أسبوع، ثم نقطتين مرتين يوميًا لمدة أسبوع، ثم يتوقف» (an empty step dose = the dose above, written again because it changed) | P1 | unit | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-028 | Given a drop unit with no amount and a step dose 1, then the step dose is not written (same as one); a step dose 2 writes «نقطتين» | P2 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-029 | Given a step dose 0.5 (unit drop), then that step reads «نصف نقطة …» | P2 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-030 | Given step doses but no unit on the dosing, then no step dose is written | P2 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-031 | Given the last step continuous, then the sentence ends «…، ثم مرة واحدة يوميًا بصفة مستمرة» without «ثم يتوقف» | P0 | unit | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-032 | Given the last step until next visit, then it ends «… حتى الزيارة القادمة» without «ثم يتوقف» | P0 | unit | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-033 | Given every-hours steps [every 6 h, 3 days], [every 8 h, 3 days], then «كل 6 ساعات لمدة 3 أيام، ثم كل 8 ساعات لمدة 3 أيام، ثم يتوقف» | P1 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-034 | Given 2 drops, left eye and steps, then the eye is written once, before the first step («نقطتين في العين اليسرى 4 مرات يوميًا …») | P1 | unit | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-035 | Given 10 steps, then one sentence with 9 «، ثم » joins plus «، ثم يتوقف» and no line break | P1 | unit | [tapering tech § Edge](../../features/tapering/tech.md#edge-cases--limitations) |
| TAPER-036 | Given ointment with step doses (step 1 = 1, step 2 = 2), then a changed step dose still reads «طبقة رقيقة» and is written again because its value changed: «طبقة رقيقة مرتين يوميًا لمدة أسبوع، ثم طبقة رقيقة مرة واحدة يوميًا لمدة أسبوع، ثم يتوقف» | P2 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول), [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-037 | Given steps joined, then the separator is exactly the Arabic comma «، ثم » (U+060C) | P1 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |

## Start, add step, total (pure logic)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TAPER-038 | Given daily 4 for 1 week, when the schedule starts, then steps [daily 4, 1 week], [daily 3, 1 week] | P0 | unit | [tapering § سيناريوهات](../../features/tapering/business.md#سيناريوهات-الاستخدام) |
| TAPER-039 | Given an empty dosing, when the schedule starts, then [daily 4, 1 week], [daily 3, 1 week] | P1 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-040 | Given daily 1, when the schedule starts, then both steps are daily 1 (never below 1) | P2 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-041 | Given every 6 hours for 5 days, when the schedule starts, then both steps are every 6 hours, 5 days (no reduction for hours) | P2 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-042 | Given bedtime / as needed / custom, or months / continuous / until next visit, when the schedule starts, then the step uses daily 4 and/or 1 week instead | P2 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-043 | Given steps ending with [daily 3, 1 week], when adding a step, then [daily 2, 1 week] is appended | P0 | unit | [tapering § سيناريوهات](../../features/tapering/business.md#سيناريوهات-الاستخدام) |
| TAPER-044 | Given the last step daily 1, when adding a step, then the new step is daily 1 | P2 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-045 | Given steps [daily 4, 1 w], [daily 2, continuous], when adding a step, then [daily 3, 1 w] is inserted before the open-ended step, which stays last | P0 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-046 | Given steps 1 week + 1 week, then the total chip reads «المدة الإجمالية: أسبوعين» (English "Total: 2 weeks") | P1 | unit+ui | [tapering § سيناريوهات](../../features/tapering/business.md#سيناريوهات-الاستخدام) |
| TAPER-047 | Given totals of 7 / 14 / 21 / 77 days in whole weeks, then «المدة الإجمالية: أسبوع» / «أسبوعين» / «3 أسابيع» / «11 أسبوعًا» | P2 | unit+ui | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-048 | Given 1 week + 3 days (10 days), then «المدة الإجمالية: 10 أيام»; 1 / 2 / 15 / 100 days read «يوم واحد» / «يومين» / «15 يومًا» / «100 يوم» | P2 | unit+ui | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-049 | Given 2 weeks of fixed steps then a continuous last step, then «المدة الإجمالية: أسبوعين، ثم بصفة مستمرة» (English "Total: 2 weeks, then: Continuous") | P1 | unit+ui | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-050 | Given steps with no fixed duration yet, then no total chip is shown | P2 | ui | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |

## Generator

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TAPER-051 | Given start 6, reduce by 2, down to 1, each 1 week, then steps daily 6, 4, 2, 1, each 1 week | P0 | unit | [tapering § سيناريوهات](../../features/tapering/business.md#سيناريوهات-الاستخدام) |
| TAPER-052 | Given start 4, reduce 1, down to 1, 3 days, then 4, 3, 2, 1 for 3 days each | P1 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-053 | Given start 6, reduce 4, down to 1, then 6, 2, 1 (always ends at "down to") | P1 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-054 | Given start 10, reduce 1, down to 1, then 10 steps (allowed) | P1 | unit | [tapering § الرسائل](../../features/tapering/business.md#الرسائل-التي-تظهر-للمستخدم) |
| TAPER-055 | Given start 11, reduce 1, down to 1 (11 steps), then no result | P1 | unit | [tapering § الرسائل](../../features/tapering/business.md#الرسائل-التي-تظهر-للمستخدم) |
| TAPER-056 | Given start 0 or 25, reduce 0, down to 0, down to above start, each 0 or 366, a non-integer (2.5) or an empty field, then no result | P1 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-057 | Given start 24, each 365 days, reduce 3, down to 1, then a valid plan (24, 21, 18, 15, 12, 9, 6, 3, 1 = 9 steps) | P2 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-058 | Given start = down to (e.g. 2 and 2), then a 1-step plan («عدد المراحل: 1», «إنشاء» enabled), which saves as a plain dosing | P2 | unit | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-059 | Given «إنشاء تلقائي…», when opened, then it is pre-filled from step 1 (start = its times a day, reduce 1, down to 1, each = its period) and shows «سيتم استبدال المراحل الحالية. يمكنك تعديل كل مرحلة بعد ذلك.» | P1 | ui | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-060 | Given a valid plan in the generator, then it shows «عدد المراحل: N»; clicking «إنشاء» replaces the steps and closes it | P0 | ui | [tapering § سيناريوهات](../../features/tapering/business.md#سيناريوهات-الاستخدام) |
| TAPER-061 | Given an invalid plan, then the generator shows «راجع الأرقام. أقصى عدد للمراحل 10.» in red and «إنشاء» is disabled | P1 | ui | [tapering § الرسائل](../../features/tapering/business.md#الرسائل-التي-تظهر-للمستخدم) |
| TAPER-062 | Given the generator, when choosing «إلغاء» (or clicking outside), then the steps are unchanged | P2 | ui | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |

## Steps editor (UI)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TAPER-063 | Given any dosing dialog (drug, protocol line, prescription line), then the «تقليل تدريجي» switch with an ⓘ («تقليل الجرعة على مراحل، …») is shown | P1 | ui | [tapering § سيناريوهات](../../features/tapering/business.md#سيناريوهات-الاستخدام) |
| TAPER-064 | Given daily 4 for 1 week, when switching tapering on, then two step rows appear (4 then 3 times a day, 1 week each) instead of the frequency/period rows | P0 | ui | [tapering § سيناريوهات](../../features/tapering/business.md#سيناريوهات-الاستخدام) |
| TAPER-065 | Given a schedule, when switching tapering off, then step 1 becomes the normal frequency and period | P0 | ui | [tapering § سيناريوهات](../../features/tapering/business.md#سيناريوهات-الاستخدام) |
| TAPER-066 | Given 9 steps, when clicking «إضافة مرحلة», then 10 steps and the button becomes disabled with the tooltip «أقصى عدد للمراحل: 10» (on hover, or at once on a phone tap) | P1 | ui | [tapering § الرسائل](../../features/tapering/business.md#الرسائل-التي-تظهر-للمستخدم) |
| TAPER-067 | Given «إضافة مرحلة» enabled, when hovering, then «تضيف مرحلة في النهاية بمرة أقل في اليوم. يمكنك تعديلها بعد ذلك.» | P2 | ui | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-068 | Given steps, when clicking a step's ✕ «حذف المرحلة», then that step is removed; with one step left the ✕ is disabled | P1 | ui | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-069 | Given steps, then only the last step's period list offers «بصفة مستمرة» and «حتى الزيارة القادمة»; the others offer أيام / أسابيع only; step frequency offers مرات في اليوم / كل عدد ساعات only | P0 | ui | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-070 | Given an open-ended period on a step that is not last, then the field is red, its value stays visible and the hint «المرحلة الأخيرة فقط يمكن أن تكون «بصفة مستمرة» أو «حتى الزيارة القادمة».» is shown; save is blocked | P1 | ui | [tapering § الرسائل](../../features/tapering/business.md#الرسائل-التي-تظهر-للمستخدم) |
| TAPER-071 | Given a step with a missing or out-of-range number, when saving, then that step's field is red and nothing is saved | P0 | ui | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-072 | Given a unit and a dose above, then step 1's dose field is disabled, shows the dose above and has the tooltip «المرحلة الأولى تأخذ الجرعة المكتوبة بالأعلى.» | P1 | ui | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-073 | Given no unit above, then the step dose fields are disabled with the tooltip «اختر الوحدة بالأعلى لتحديد جرعة خاصة لكل مرحلة.» (on hover, or at once on a phone tap) | P1 | ui | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-074 | Given a unit above, then step 2+ dose fields are enabled, their placeholder is the dose above (or 1), and the tooltip reads «جرعة هذه المرحلة بنفس الوحدة المختارة بالأعلى. …» | P2 | ui | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| TAPER-075 | Given a step dose typed (step 2 = 1 drop), then the preview shows the step dose in the sentence | P0 | ui | [tapering § سيناريوهات](../../features/tapering/business.md#سيناريوهات-الاستخدام) |
| TAPER-076 | Given a protocol line whose drug default is a taper and no override schedule, then the dialog shows «الجرعة الافتراضية للدواء فيها تقليل تدريجي. فعّل هذا الخيار لتغييره في هذا البروتوكول.» and the preview shows the drug's steps | P1 | ui | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-077 | Given that protocol line, when switching tapering on, then the drug's steps are copied into the override for editing | P0 | ui | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
| TAPER-078 | Given a drug saved with a taper, when its dialog is reopened, then the switch is on and the steps are shown as saved | P0 | e2e | [tapering § سيناريوهات](../../features/tapering/business.md#سيناريوهات-الاستخدام) |
| TAPER-079 | Given a drug with a taper default, when added to a prescription, then the line shows the full taper sentence and «تعديل الجرعة» opens with the steps | P0 | e2e | [tapering § القواعد](../../features/tapering/business.md#القواعد-التشغيلية) |
