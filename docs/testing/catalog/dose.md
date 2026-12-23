# DOSE — Structured dosing

Sources: [dosing business](../../features/dosing/business.md), [dosing tech](../../features/dosing/tech.md),
`ClinicHub.Web/src/features/dosing/dosingText.ts`, `src/i18n/locales/rxTextAr.ts`, `ClinicHub.Domain/Catalog/DosingRules.cs`.
Sentence cases are `unit` (Vitest on `dosingToText`); the parity fixture (D6) also runs the validity/normalization rows
through xUnit (`DosingRules`) and Vitest (`normalizeDosing`/`dosingErrors`).

## Sentence: dose and unit

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| DOSE-001 | Given unit drop and amounts empty / 1 / 2, then the sentence starts «نقطة واحدة» / «نقطة واحدة» / «نقطتين» | P0 | unit | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-002 | Given unit drop and amounts 3 / 10 (few), then «3 نقاط» / «10 نقاط» | P0 | unit | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-003 | Given unit drop and amounts 11 / 99 (many), then «11 نقطة» / «99 نقطة» | P0 | unit | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-004 | Given unit drop and amounts 100 / 101 / 102 / 1000 (other), then «100 نقطة» / «101 نقطة» / «102 نقطة» / «1000 نقطة» | P1 | unit | [dosing tech § i18n](../../features/dosing/tech.md#i18n) |
| DOSE-005 | Given unit drop and amounts 103 (few) / 111 (many), then «103 نقاط» / «111 نقطة» | P2 | unit | [dosing tech § i18n](../../features/dosing/tech.md#i18n) |
| DOSE-006 | Given unit drop and amount 0.5, then «نصف نقطة» | P0 | unit | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-007 | Given unit drop and amounts 1.5 / 0.25, then «1.5 نقطة» / «0.25 نقطة» | P1 | unit | [dosing tech § Edge](../../features/dosing/tech.md#edge-cases--limitations) |
| DOSE-008 | Given unit tablet and amounts empty / 1 / 2 / 3 / 10, then «قرص واحد» / «قرص واحد» / «قرصين» / «3 أقراص» / «10 أقراص» | P0 | unit | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-009 | Given unit tablet and amounts 11 / 99 / 100 / 103 / 111, then «11 قرصًا» / «99 قرصًا» / «100 قرص» / «103 أقراص» / «111 قرصًا» | P1 | unit | [dosing tech § i18n](../../features/dosing/tech.md#i18n) |
| DOSE-010 | Given unit tablet and amounts 0.5 / 1.5, then «نصف قرص» / «1.5 قرص» | P0 | unit | [dosing tech § Edge](../../features/dosing/tech.md#edge-cases--limitations) |
| DOSE-011 | Given unit capsule and amounts empty / 1 / 2 / 3 / 10, then «كبسولة واحدة» / «كبسولة واحدة» / «كبسولتين» / «3 كبسولات» / «10 كبسولات» | P0 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-012 | Given unit capsule and amounts 11 / 100 / 0.5 / 1.5, then «11 كبسولة» / «100 كبسولة» / «نصف كبسولة» / «1.5 كبسولة» | P1 | unit | [dosing tech § i18n](../../features/dosing/tech.md#i18n) |
| DOSE-013 | Given unit ml and amounts empty / 1 / 2 / 5 / 11 / 100, then «1 مل» / «1 مل» / «2 مل» / «5 مل» / «11 مل» / «100 مل» | P0 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-014 | Given unit ml and amounts 0.5 / 2.5, then «نصف مل» / «2.5 مل» | P1 | unit | [dosing tech § i18n](../../features/dosing/tech.md#i18n) |
| DOSE-015 | Given unit application and amounts empty / 1 / 2 / 3 / 11 / 100 / 0.5 / 1.5, then always «طبقة رقيقة» | P0 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-016 | Given no unit (and no amount), then the sentence has no dose part | P1 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |

## Sentence: eye, frequency, duration, order

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| DOSE-017 | Given eye right / left / both, then the eye part is «في العين اليمنى» / «في العين اليسرى» / «في العينين» | P0 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-018 | Given eye none, not set, or ask, then the sentence has no eye part and no double space | P0 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-019 | Given daily 1 / 2 / 3 / 10, then «مرة واحدة يوميًا» / «مرتين يوميًا» / «3 مرات يوميًا» / «10 مرات يوميًا» | P0 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-020 | Given daily 11 / 24, then «11 مرة يوميًا» / «24 مرة يوميًا» | P0 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-021 | Given every-hours 1 / 2 / 3 / 8 / 10, then «كل ساعة» / «كل ساعتين» / «كل 3 ساعات» / «كل 8 ساعات» / «كل 10 ساعات» | P0 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-022 | Given every-hours 11 / 12 / 72, then «كل 11 ساعة» / «كل 12 ساعة» / «كل 72 ساعة» | P0 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-023 | Given frequency bedtime / asNeeded, then «قبل النوم» / «عند اللزوم» | P0 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-024 | Given a custom frequency "  صباحًا ومساءً  ", then the sentence contains «صباحًا ومساءً» exactly as typed, trimmed | P0 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-025 | Given daily or every-hours without a number (incomplete), then the sentence has no frequency part | P2 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-026 | Given days 1 / 2 / 3 / 10, then «لمدة يوم واحد» / «لمدة يومين» / «لمدة 3 أيام» / «لمدة 10 أيام» | P0 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-027 | Given days 11 / 99 / 100 / 101 / 103 / 111 / 365, then «لمدة 11 يومًا» / «لمدة 99 يومًا» / «لمدة 100 يوم» / «لمدة 101 يوم» / «لمدة 103 أيام» / «لمدة 111 يومًا» / «لمدة 365 يومًا» | P1 | unit | [dosing tech § i18n](../../features/dosing/tech.md#i18n) |
| DOSE-028 | Given weeks 1 / 2 / 3 / 10, then «لمدة أسبوع» / «لمدة أسبوعين» / «لمدة 3 أسابيع» / «لمدة 10 أسابيع» | P0 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-029 | Given weeks 11 / 52 / 100, then «لمدة 11 أسبوعًا» / «لمدة 52 أسبوعًا» / «لمدة 100 أسبوع» | P1 | unit | [dosing tech § i18n](../../features/dosing/tech.md#i18n) |
| DOSE-030 | Given months 1 / 2 / 3 / 6 / 10, then «لمدة شهر» / «لمدة شهرين» / «لمدة 3 أشهر» / «لمدة 6 أشهر» / «لمدة 10 أشهر» | P0 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-031 | Given months 11 / 12 / 100, then «لمدة 11 شهرًا» / «لمدة 12 شهرًا» / «لمدة 100 شهر» | P1 | unit | [dosing tech § i18n](../../features/dosing/tech.md#i18n) |
| DOSE-032 | Given duration continuous / untilNextVisit, then «بصفة مستمرة» / «حتى الزيارة القادمة» | P0 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-033 | Given days / weeks / months without a number (incomplete), then the sentence has no duration part | P2 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-034 | Given 2 drops, left eye, daily 6, 2 weeks, then exactly «نقطتين في العين اليسرى 6 مرات يوميًا لمدة أسبوعين» (order dose → eye → frequency → duration, single spaces) | P0 | unit | [dosing § الهدف](../../features/dosing/business.md#الهدف) |
| DOSE-035 | Given 1 tablet, no eye, every 8 hours, 5 days, then «قرص واحد كل 8 ساعات لمدة 5 أيام» | P0 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-036 | Given ointment, both eyes, bedtime, until next visit, then «طبقة رقيقة في العينين قبل النوم حتى الزيارة القادمة» | P1 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-037 | Given only an eye (right), then «في العين اليمنى»; only a duration (1 week), then «لمدة أسبوع»; only a frequency (as needed), then «عند اللزوم» | P1 | unit | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-038 | Given 1 drop, right eye, custom «بعد الأكل», continuous, then «نقطة واحدة في العين اليمنى بعد الأكل بصفة مستمرة» | P1 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-039 | Given an empty dosing, null or undefined, then `dosingToText` returns "" | P0 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-040 | Given the interface in English, then `dosingToText` still returns the same Arabic sentence (fixed Arabic translator) | P0 | unit | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-041 | Given any sentence, then all numbers are Western digits (1, 2, 3), never Arabic-Indic (١، ٢، ٣) | P0 | unit | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-042 | Given a dosing with fields that don't apply (e.g. bedtime with value 3, continuous with value 4, custom text with daily), then the sentence ignores them («قبل النوم», «بصفة مستمرة») | P1 | unit | [dosing tech § Backend](../../features/dosing/tech.md#backend) |

## Validation limits (both sides of each)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| DOSE-043 | Given dose amount 0 or -1 (with a unit), then invalid (`doseAmount` on the client, `invalidDosing` on the API) | P0 | unit+api | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-044 | Given dose amount 0.001, 0.5, 1000 (with a unit), then valid | P1 | unit+api | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-045 | Given dose amount 1000.5 (or 1001), then invalid | P0 | unit+api | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-046 | Given a dose amount without a unit, then invalid (client highlights the unit; API `invalidDosing`) | P0 | unit+api | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-047 | Given a unit without an amount, then valid (reads as one) | P1 | unit+api | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-048 | Given daily with 0 / 1 / 24 / 25 times, then invalid / valid / valid / invalid | P0 | unit+api | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-049 | Given daily without a number, then invalid (`frequencyValue`) | P0 | unit+api | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-050 | Given every-hours with 0 / 1 / 72 / 73 hours, then invalid / valid / valid / invalid; without a number, invalid | P0 | unit+api | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-051 | Given custom frequency with no text, or only spaces, then invalid (`frequencyText`) | P0 | unit+api | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-052 | Given custom text of 200 characters (after trim), then valid; 201 characters, then API `invalidDosing` | P1 | api | [dosing tech § Data model](../../features/dosing/tech.md#data-model) |
| DOSE-053 | Given the custom text field, when typing or pasting more than 200 characters, then the field stops at 200 | P2 | ui | [dosing tech § Data model](../../features/dosing/tech.md#data-model) |
| DOSE-054 | Given custom text containing a NUL, then API `invalidDosing` | P2 | api | [drugs tech § Backend](../../features/drugs/tech.md#backend-clinichubapplicationfeaturescatalogdrugs-catalogcategories) |
| DOSE-055 | Given days / weeks / months with 0 / 1 / 365 / 366, then invalid / valid / valid / invalid; without a number, invalid (`durationValue`) | P0 | unit+api | [dosing § القواعد](../../features/dosing/business.md#القواعد-التشغيلية) |
| DOSE-056 | Given an unknown code (unit "spoon", frequency "weekly", duration "years", eye "top"), then API `invalidDosing` | P1 | api | [dosing tech § Data model](../../features/dosing/tech.md#data-model) |
| DOSE-057 | Given a code in another case ("Drop", "Daily"), then API `invalidDosing` (codes are exact) | P2 | api | [dosing tech § Data model](../../features/dosing/tech.md#data-model) |
| DOSE-058 | Given eye `ask` on a drug's default dosing, then 400 `invalidDosing`; on a protocol line, accepted | P0 | api | [dosing tech § Backend](../../features/dosing/tech.md#backend) |
| DOSE-059 | Given an empty dosing, then valid (no errors) and normalized to null (API) / `isDosingEmpty` true (client) | P1 | unit+api | [dosing tech § Backend](../../features/dosing/tech.md#backend) |
| DOSE-060 | Given an invalid dosing reaching the API (e.g. through a stale form), when saving, then «بعض بيانات الجرعة ناقصة أو غير صحيحة.» (English "Some dosing values are missing or invalid.") shows under the dosing section (`defaultDosing`, no toast) and the dialog stays open (D22) | P1 | api+ui | [dosing § الرسائل](../../features/dosing/business.md#الرسائل-التي-تظهر-للمستخدم) |

## Normalization (parity fixture: C# and TypeScript)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| DOSE-061 | Given bedtime / asNeeded / custom with a `frequencyValue`, then normalize drops the value | P1 | unit | [dosing tech § Backend](../../features/dosing/tech.md#backend) |
| DOSE-062 | Given a non-custom frequency with `frequencyText`, then normalize drops the text; custom text is trimmed | P1 | unit | [dosing tech § Backend](../../features/dosing/tech.md#backend) |
| DOSE-063 | Given continuous / untilNextVisit with a `durationValue`, then normalize drops the value | P1 | unit | [dosing tech § Backend](../../features/dosing/tech.md#backend) |
| DOSE-064 | Given blank strings for codes (`doseUnit:""`, `eye:" "`, a step's `frequency` / `durationUnit`), then they normalize to null, in the API and in the SPA's `normalizeDosing` / `normalizeStep` (so `isDosingEmpty` and `dosingErrors` agree with the API: a dose amount with a blank unit is missing its unit) | P2 | unit | [dosing tech § Backend](../../features/dosing/tech.md#backend), [§ Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-065 | Given all fields empty, then normalize returns null (API) and the drug stores `defaultDosing: null` | P1 | unit+api | [dosing tech § Data model](../../features/dosing/tech.md#data-model) |
| DOSE-066 | Given the same input, then C# `DosingRules.Normalize`/`IsValid` and TS `normalizeDosing`/`dosingErrors` agree for every row of `tests/fixtures/dosing-cases.json` | P0 | unit | [M1.6 § D6](../../design/m1.6-test-foundation.md#d6-rule-parity-between-c-and-typescript) |
| DOSE-067 | Given two dosings that differ only in fields that don't apply, then `sameDosing` is true | P1 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-068 | Given `eyeKey` of a dosing without an eye, then "none"; `otherEye` right↔left, and null for both/none/ask | P1 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-088 | Given `hasDosingInstructions`, then false for null, `{}` and a dosing with only an eye (right, left, both, none or ask); true as soon as a dose unit, a frequency, a duration or taper steps is set | P1 | unit | [dosing tech § Edge](../../features/dosing/tech.md#edge-cases--limitations) |

## Merge (drug default → protocol override)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| DOSE-069 | Given an empty override, then `mergeDosing` returns the base | P0 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-070 | Given an override with only a dose (amount + unit), then dose from the override, frequency/duration/eye from the base | P0 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-071 | Given an override with only a unit (no amount) over a base "2 drops", then the merged dose is the override's unit with no amount (reads as one) | P2 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-072 | Given an override frequency daily 6 over base daily 4 / every 8 hours / custom, then the frequency and its value or text come from the override only | P0 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-073 | Given an override duration over a base duration, then duration + value come from the override | P0 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-074 | Given an override eye (incl. "none" and "ask") over a base eye "right", then the override eye wins; no override eye keeps "right" | P0 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-075 | Given a null base (drug without default) and an override, then the merge equals the normalized override | P1 | unit | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |

## Dosing fields (UI)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| DOSE-076 | Given the dosing fields, then unit offers نقطة / قرص / كبسولة / مل / دهان (مرهم), frequency مرات في اليوم / كل عدد ساعات / قبل النوم / عند اللزوم / نص مخصص, period أيام / أسابيع / أشهر / بصفة مستمرة / حتى الزيارة القادمة, eye اليمنى / اليسرى / العينين / بدون عين (English labels in the English UI) | P1 | ui | [dosing § الحقول](../../features/dosing/business.md#الحقول) |
| DOSE-077 | Given frequency «مرات في اليوم» or «كل عدد ساعات», then a number field «العدد» or «الساعات» appears next to it; for the others it is hidden | P1 | ui | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-078 | Given frequency «نص مخصص», then a text field «نص عدد المرات» (direction auto) appears | P1 | ui | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-079 | Given period days/weeks/months, then a number field «المدة» appears; for continuous/until next visit it is hidden | P1 | ui | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-080 | Given the eye toggle with «اليمنى» selected, when clicking «اليمنى» again, then the eye is cleared | P2 | ui | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-081 | Given the dosing fields, when changing any field, then the preview «نص الروشتة» updates at once with the Arabic sentence | P0 | ui | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-082 | Given no dosing, then the preview shows «لا توجد جرعة محددة» (English "No dosing set") in a muted color | P1 | ui | [dosing § الرسائل](../../features/dosing/business.md#الرسائل-التي-تظهر-للمستخدم) |
| DOSE-083 | Given the dose field, when hovering it, then the tooltip «اكتب 0.5 لنصف قرص أو نصف نقطة.» shows | P2 | ui | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| DOSE-084 | Given an invalid dosing and a save attempt, then exactly the invalid fields are red (amount, unit, times/hours, custom text, duration number), and fixing a field removes its red | P0 | ui | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-085 | Given an invalid dosing, then no field is red before the first save attempt | P2 | ui | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-086 | Given quick successive edits (typing the amount then picking the unit at once), then both changes are kept | P2 | ui | [dosing tech § Frontend](../../features/dosing/tech.md#frontend-srcfeaturesdosing) |
| DOSE-087 | Given an own drug with a default dosing, then its sentence shows under its name in the drugs table, the drug tree and the read-only details (shared drugs never have a dosing) | P0 | e2e | [dosing § كيف تعمل الجرعة](../../features/dosing/business.md#كيف-تعمل-الجرعة-على-ثلاثة-مستويات), [design D3](../../design/m1.7-shared-catalog.md#d3-drug-fields) |
