# Structured dosing (Feature 1): technical

## Summary
A reusable **Dosing** value (dose + unit, frequency, duration, eye) that turns into one Arabic
prescription sentence. Today it is used as a drug's **default dosing** and on each **prescription
line**, and as a **protocol line override** (Feature 2). Saved prescriptions (a possible later feature) can reuse it.

Dosing flows down three levels, each pre-filling the next:
drug default → protocol override (empty parts inherit) → prescription line (edited per patient).

## Data model
`ClinicHub.Domain/Catalog/Dosing.cs`: an EF **owned type**, stored as columns on the owner's table, prefixed
with the navigation name (e.g. `Drugs.DefaultDosing_Frequency`). All fields optional.

| Field | Type | Allowed values / rules |
|---|---|---|
| DoseAmount | decimal? | > 0 and ≤ 1000; requires DoseUnit |
| DoseUnit | string(20) | `drop`, `tablet`, `capsule`, `ml`, `application` |
| Frequency | string(20) | `daily`, `everyHours`, `bedtime`, `asNeeded`, `custom` |
| FrequencyValue | int? | times/day for `daily` (1–24); hours for `everyHours` (1–72) |
| FrequencyText | string(200) | required for `custom` |
| DurationValue | int? | 1–365, for `days`/`weeks`/`months` |
| DurationUnit | string(20) | `days`, `weeks`, `months`, `continuous`, `untilNextVisit` |
| Eye | string(10) | `right`, `left`, `both`, `none` (null = not set); protocol lines also `ask` |
| TaperSteps | JSON text | optional tapering schedule (2–10 steps); replaces Frequency/Duration. See [tapering](../tapering/tech.md) |

- Codes live in `DosingCodes`; the frontend mirrors them in `features/dosing/types.ts`. **Keep both in sync.**
- `Drug.DefaultDosing` (nullable). An all-null dosing is stored as null.
- Migrations: the columns (9 nullable on `Drugs`, 9 on `ProtocolItems`, named `DrugGroupItems` until `RenameGroupsToProtocols`) are part of `Initial`. History: they came
  in `AddDrugDefaultDosing`, `AddGroupItemDosing` and `AddTaperSteps` (no data changes), SQLite migrations later folded
  into the single PostgreSQL `Initial` ([migrations](../../tech/overview.md#migrations)).
- EF logs a startup warning that `Dosing` is an "optional dependent without a required property".
  That is expected: an all-null dosing reads back as `null`.

## Backend
- `ClinicHub.Domain/Catalog/DosingRules.cs` (pure, no dependencies)
  - `Normalize`: trims, drops fields that don't apply (value for non-numeric frequency/duration,
    text for non-custom), returns null when empty.
  - `IsValid(dosing, allowAskEye)`: true when valid (or null); the validators map false to
    `invalidDosing` (`DrugErrors.InvalidDosing`, `ProtocolErrors.InvalidDosing`).
    `allowAskEye` accepts the `ask` eye (`DosingCodes.ProtocolEyes`); only protocol lines pass `true`.
- Drugs API accepts/returns `defaultDosing` (see [drugs tech](../drugs/tech.md)). `CreateDrugCommandValidator` /
  `UpdateDrugCommandValidator` check the name, the description (`invalidText`), then the normalized dosing.
- Configuration helper `DosingConfiguration.Configure` (in
  `ClinicHub.Infrastructure/Database/Configurations/Catalog/`) sets column lengths for any owned Dosing; reuse it
  for future owners
  (`OwnsOne(x => x.SomeDosing, DosingConfiguration.Configure)`).

## Frontend (`src/features/dosing/`)
- `types.ts`: code lists, `Dosing` type, and helpers that match the API rules:
  `normalizeDosing`, `isDosingEmpty`, `dosingErrors` (list of invalid fields), `eyeKey`
  (`eye ?? "none"`; a blank eye is `"none"` too), `otherEye` (right ↔ left), `mergeDosing(base, override)` (each empty part of
  the override is taken from the base: dose, frequency, duration, eye; a tapering schedule counts
  as frequency + duration together), `sameDosing` (compare normalized values), `ASK_EYE`.
  As in the API (`DosingRules.Blank`), `normalizeDosing` / `normalizeStep` treat a blank code (`""`, `" "`) as no code:
  `doseUnit`, `frequency`, `durationUnit`, `eye` and a step's `frequency` / `durationUnit` become null (a set code is
  kept as is). The selects never send one; this keeps the helpers in parity with the API (`DOSE-064`).
- `dosingText.ts` → `dosingToText(dosing)`: builds the sentence **always in Arabic**, using
  `i18n.getFixedT("ar")`. Order: dose → eye → frequency → duration; missing parts are skipped.
  `0.5` uses the "half" wording (نصف قرص). Example: «نقطتين في العين اليسرى 6 مرات يوميًا لمدة أسبوعين».
- `components/DosingFields.tsx`: the form (dose + unit, frequency + times/hours or custom text,
  period + duration, eye toggle) with a live preview. `onChange` is a **state setter**
  (`Dispatch<SetStateAction<Dosing>>`) so quick successive edits merge into the latest value.
  `showErrors` highlights fields from `dosingErrors`. Frequency and duration rows put the dropdown first, then the number; the dose row is amount, then unit.
  **Inherit mode** (`inheritFrom={drugDefault}`): empty selects display "Drug default" and the
  preview shows the merged result. `allowAskEye` adds the "Ask when adding" eye.
- `components/DosingLineList.tsx`: shared numbered, drag-to-reorder list of `{ key, drug }` lines
  with ✎ / ⊕ (other eye) / ✕ actions and a `renderDetails` slot. Used by prescription lines and
  protocol lines.
- `components/DosingText.tsx`: renders the sentence (`dir="rtl"`, aligned with the interface direction).

### i18n
- UI labels: `dosing.*` in `locales/en/` and `locales/ar/` (normal translations).
- Prescription wording: `i18n/locales/rxTextAr.ts`, plugged into **both** locales as `rxText`.
  The output is Arabic in every interface language (business decision). It uses Arabic plural
  suffixes `_zero/_one/_two/_few/_many/_other` (CLDR Arabic, whole numbers by `n % 100`: few = `n % 100` in 3–10,
  e.g. 3, 10, 103; many = `n % 100` in 11–99, e.g. 11, 99, 111; other = the rest: 100, 101, 102, fractions).
- Numbers are Western digits (1, 2, 3).

## Edge cases & limitations
- No dosing instructions (no dose unit, frequency, duration or tapering: an empty dosing, or only an eye;
  `hasDosingInstructions` in `types.ts`) → prescription and protocol lines fall back to the drug's description, followed
  by the eye part if any (`LineDetails`, `prescriptionText.ts`; M1.6.1, Q2: before, an eye alone hid the description).
- `application` (ointment) renders as «طبقة رقيقة» regardless of amount.
- Decimal amounts other than 0.5 use the `_other` form (e.g. «1.5 قرص»).
- Code lists are fixed in code (MVP). Changing a code requires a data migration for stored values.

## Testing notes
Automated since M1.6 ([testing README](../../testing/README.md)): catalog area
[DOSE](../../testing/test-catalog.md#dose--structured-dosing); a change here adds or fixes its cases and tests.

| Level | Tests |
|---|---|
| unit | `tests/ClinicHub.UnitTests/Catalog/StructuredDosing/` (`DosingRules`), `Catalog/Parity/` (the C#/TypeScript parity fixture `tests/fixtures/dosing-cases.json`); Vitest `ClinicHub.Web/src/features/dosing/types.test.ts`, `dosingText.test.ts` (every Arabic sentence case), `parity.test.ts` (the same fixture against `types.ts`) |
| api | `tests/ClinicHub.IntegrationTests/Catalog/Doses/DosingTests.cs` (`./test.ps1 -Area catalog`) |
| ui | `ClinicHub.Web/src/features/dosing/components/` (`DosingFields`), `src/features/drugs/components/DrugFormDialog.test.tsx` |
| e2e | `ClinicHub.Web/e2e/catalog/drugs-crud.spec.ts` |

A rule changed here changes both `DosingRules` and `types.ts`: add or fix its row in `dosing-cases.json`
([fixtures README](../../../tests/fixtures/README.md)).
