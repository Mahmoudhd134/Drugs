# Test catalog

Status: **in use**: written in M1.6.1 (2026-10-15) and automated in M1.6; the M1.6 final review (2026-10-16) fixed
rows against their sources and added TAPER-080, UX-038, UX-039 and ADM-292 (1,191 cases then, 1,194 after it; M1.7a, the rename to protocols, added 14 and later retired GRP-100: 1,207; M1.7b, the shared catalog core and admin, added 172 and retired DRUG-055: 1,378; M1.7c, the drug tree and the drugs-page filters, added 79 and retired DRUG-060: 1,456 then; prescription print templates step 1 added 94, and steps 2, 3 and 4 more; attachments part 1 added 131 and part 2 added 85: the [summary](#summary) has the count now); every later step adds and fixes its
cases ([below](#how-tests-reference-cases)). Gates (`full` tier): 100% of the P0 and P1 cases have a test, P2 is reported.
Running and writing the tests: [testing README](../README.md). Defined by the [M1.6 test foundation design](../../design/m1.6-test-foundation.md)
([D2](../../design/m1.6-test-foundation.md#d2-test-catalog), [D3](../../design/m1.6-test-foundation.md#d3-test-stack-and-layout),
[D7](../../design/m1.6-test-foundation.md#d7-what-stays-manual)).

## Purpose

The MVP ends with one full, free acceptance test by the client. This catalog lists everything the client could check,
one behavior per line, taken from the business docs (the client's view) and the tech docs (API rules, exact codes): every
rule and limit (both sides), every message, permissions, clinic isolation, both languages, phone width, double clicks,
stale data and lost access. One file per module: the [summary](#summary) links them.
M1.6 turned the cases into automated tests (phases A–C of the
[design](../../design/m1.6-test-foundation.md#7-sub-steps-and-phases)); the `manual` ones and every P0 case are also run by
hand in the [dress rehearsal](../dress-rehearsal.md). The feature docs stay the source of truth: when a
case and its source disagree, the source wins and the case is fixed.

## How to read it

| Column | Meaning |
|---|---|
| ID | `<AREA>-<NNN>`. Fixed from this version on: a removed case leaves its number unused, a new case takes the area's next number |
| Case | One behavior: given / when / then. Codes in backticks; messages quoted exactly as in `locales/ar` (Arabic) and `locales/en` (English, "en …"). A name inside a message is wrapped in the bidi isolates U+2068/U+2069 (not shown) |
| P | **P0** acceptance-critical (the client would notice; data, isolation, security, the main flows); **P1** an important rule or message; **P2** an edge case or cosmetic |
| Level | Where the case is cheapest to test reliably: `unit` (a pure function), `api` (integration through HTTP), `ui` (a component), `e2e` (a browser journey), `manual` (only what can't be automated: pasting into Word or Notepad, a real phone, the HTTPS deployment). Two levels (`api+e2e`): a rule enforced by the server whose message the user sees; the case needs a test at each |
| Source | The doc section that states the behavior (relative links) |

- Fixtures: integration tests run in the `Testing` environment with the intended OTP limits (5 attempts, 60 s, 5 per
  hour) and a frozen test clock ([D3](../../design/m1.6-test-foundation.md#d3-test-stack-and-layout)); test data is built
  through the real use cases. Example names in the cases: clinics A, B, C; drugs "Tobradex", "Vigamox", "Pred Forte" and
  «قطرة مرطبة»; protocols "Post cataract" (P).
- Dosing sentences are the exact output of `dosingToText` (`rxTextAr.ts`). Arabic plural classes: one = 1, two = 2,
  few = n % 100 in 3–10, many = n % 100 in 11–99, other = everything else (100, 101, 102, fractions).

## How tests reference cases

- Vitest levels come from the file: `*.test.ts` proves `unit`, `*.test.tsx` (a component test) proves `ui`, and also
  `unit` for a case without a `ui` level ([testing README](../README.md#the-test-catalog-and-traceability)).
- Every test names the cases it proves: xUnit `[Trait("Case", "AUTH-012")]`, Vitest and Playwright `@AUTH-012` in the
  test title. A test may prove several cases; a case may need several tests (one per level for `api+e2e`).
- No "covered by" column here: `tests/tools/traceability` lists the IDs found in the tests and fails when a P0 or P1 case
  has no test or a test names an unknown ID (report in `artifacts/`). Gate: 100% of P0 and P1; P2 is reported, not
  gated ([D5](../../design/m1.6-test-foundation.md#d5-coverage-and-mutation-gates); the user's trim, 2026-10-15).
- E2E covers P0 and P1 cases only (Chromium only): a P2 case whose level includes `e2e` is covered by a component or
  `api` test where that is cheap, else left open (reported).
- Every later step adds its feature's cases to their module's file, in the same commit as its docs and tests (a new area, with its own file
  `<area>.md` and its line in the summary, only for a new feature), fixes the cases whose behavior it changes, and updates the [summary](#summary) counts
  ([testing README § The test catalog](../README.md#the-test-catalog-and-traceability)).
- `manual` cases are not automated: they are run in the [dress rehearsal](../dress-rehearsal.md) (with every P0 case).

## Open questions

Product decisions not settled by the docs or the code are asked to the user and marked in the cases they touch
(`(Qn)`); once answered, the docs, the code (if needed) and the cases are updated and the marker removed. None is open:
M1.6.1's Q1–Q6 were answered on 2026-10-15 (kept: Undo after «مسح الكل» restores the cleared list, stale pickers until
they reload, landlines accepted as phones, «، » between protocol names; changed: a dosing with only an eye shows the
description (RX-010), Arabic-normalized search (DRUG-088 to DRUG-102, GRP-096, ADM-287 to ADM-291)).

## Summary

Cases per area and priority, and per level (a case with two levels counts once in each).

| Area | P0 | P1 | P2 | Total | unit | api | ui | e2e | manual |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [AUTH](auth.md) | 60 | 86 | 57 | 203 | 5 | 116 | 55 | 48 | 1 |
| [ISO](iso.md) | 24 | 19 | 6 | 49 | 0 | 44 | 1 | 5 | 0 |
| [ACC](acc.md) | 37 | 33 | 26 | 96 | 9 | 59 | 16 | 12 | 1 |
| [ERR](err.md) | 4 | 18 | 10 | 32 | 9 | 20 | 3 | 2 | 0 |
| [ADM](adm.md) | 58 | 145 | 92 | 295 | 3 | 167 | 79 | 49 | 0 |
| [DRUG](drug.md) | 24 | 48 | 32 | 104 | 0 | 66 | 23 | 16 | 0 |
| [GRP](grp.md) | 33 | 46 | 26 | 105 | 2 | 36 | 43 | 25 | 0 |
| [DOSE](dose.md) | 44 | 32 | 12 | 88 | 69 | 18 | 13 | 1 | 0 |
| [TAPER](taper.md) | 25 | 35 | 20 | 80 | 55 | 19 | 24 | 2 | 0 |
| [RX](rx.md) | 40 | 46 | 24 | 110 | 38 | 0 | 25 | 50 | 3 |
| [I18N](i18n.md) | 12 | 9 | 7 | 28 | 8 | 0 | 5 | 15 | 0 |
| [UX](ux.md) | 6 | 24 | 18 | 48 | 6 | 0 | 20 | 23 | 3 |
| [CAT](cat.md) | 73 | 112 | 75 | 260 | 14 | 138 | 66 | 58 | 2 |
| [TPL](tpl.md) | 92 | 272 | 80 | 444 | 87 | 41 | 180 | 172 | 6 |
| [ATT](att.md) | 83 | 107 | 28 | 218 | 69 | 82 | 62 | 17 | 2 |
| [MOD](mod.md) | 10 | 8 | 0 | 18 | 18 | 0 | 0 | 0 | 0 |
| [TRIAL](trial.md) | 19 | 17 | 1 | 37 | 0 | 35 | 1 | 1 | 0 |
<<<<<<< HEAD
| [ACT](act.md) | 47 | 13 | 0 | 60 | 29 | 26 | 4 | 2 | 0 |
| [PLACE](place.md) | 21 | 9 | 0 | 30 | 11 | 5 | 10 | 7 | 0 |
=======
<<<<<<< HEAD
| [ACT](act.md) | 47 | 13 | 0 | 60 | 29 | 26 | 4 | 2 | 0 |
| [PLACE](place.md) | 21 | 9 | 0 | 30 | 11 | 5 | 10 | 7 | 0 |
>>>>>>> core/step-1-ui-tests-words
| [ANS](ans.md) | 31 | 15 | 2 | 48 | 11 | 33 | 4 | 0 | 0 |
| [PART](part.md) | 82 | 82 | 4 | 168 | 3 | 0 | 101 | 68 | 0 |
| [LOOK](look.md) | 31 | 14 | 4 | 49 | 40 | 5 | 0 | 4 | 0 |
| [REQ](req.md) | 57 | 24 | 1 | 82 | 11 | 71 | 0 | 0 | 0 |
| [RUN](run.md) | 13 | 11 | 1 | 25 | 6 | 11 | 4 | 6 | 0 |
<<<<<<< HEAD
| **All** | **1140** | **1308** | **529** | **2977** | **603** | **1145** | **772** | **607** | **18** |
=======
| **All** | **1140** | **1308** | **529** | **2977** | **603** | **1145** | **772** | **607** | **18** |
=======
| [ACT](act.md) | 39 | 9 | 0 | 48 | 26 | 19 | 2 | 2 | 0 |
| [PLACE](place.md) | 19 | 6 | 0 | 25 | 9 | 3 | 9 | 7 | 0 |
| [ANS](ans.md) | 18 | 11 | 1 | 30 | 8 | 18 | 4 | 0 | 0 |
| [REQ](req.md) | 57 | 24 | 1 | 82 | 11 | 71 | 0 | 0 | 0 |
| [RUN](run.md) | 13 | 11 | 1 | 25 | 6 | 11 | 4 | 6 | 0 |
| **All** | **1140** | **1308** | **529** | **2977** | **603** | **1145** | **772** | **607** | **18** |
>>>>>>> core/step-1-tests-2-web
>>>>>>> core/step-1-ui-tests-words
