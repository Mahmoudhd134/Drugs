# Clinic Drugs (ClinicHub)

Web app for a clinic: drug catalog, protocols (treatment templates), and a prescription builder
that copies text for Word. ASP.NET Core 9 + EF Core + PostgreSQL API; React + TypeScript + MUI SPA;
UI in English and Arabic (RTL). Drug/protocol content is not translated.
`ClinicHub` is the neutral code name (renamed from `Drags` on 2026-10-14); the PostgreSQL database,
user, Docker Compose project and volume keep the legacy name `drags`.
Backend projects: `ClinicHub.Domain` ← `ClinicHub.Application` ← `ClinicHub.Infrastructure` ← `ClinicHub.Api`
(`docs/design/architecture.md`).

## Before any change
Read the docs, they are the source of truth for how and why things work:
- `docs/tech/overview.md`: architecture, conventions, API, data model, checklist
- `docs/business/overview.md`: (Arabic) what the clinic can do today and the business rules
- `docs/features/<feature>/tech.md` and `business.md` for every feature you touch
- `docs/testing/README.md`: running and writing the tests (cases: `docs/testing/catalog/`)

## When adding or changing a feature
- Copy `docs/features/_template/` to `docs/features/<feature>/` and fill in **both** files
  (tech in English, business in Arabic). Update both overviews if you add endpoints, tables, pages
  or user-visible capabilities. Update docs in the same commit as the code.
- Tests: add the feature's cases to its file in `docs/testing/catalog/` (fix the ones whose behavior changed) and write a
  test at each case's level (unit, api, ui, e2e), tagged with the case IDs, merged with the code on the feature branch
  (`docs/testing/README.md` "Adding a test"; who writes them: "Feature workflow" below). Never weaken a test to make it pass.
- UI strings go in the module's files, `ClinicHub.Web/src/i18n/locales/en/<module>.ts` **and** `ar/<module>.ts` (a new
  module: a new file plus one line in each `index.ts`); check the UI in Arabic (RTL).
- Permissions go in the module's file, `Permissions.<Module>.cs`, and its copy `permissions.<module>.ts`; a new resource
  is also listed in `Permissions.Resources`, which sets the order.
- One module uses another only through its contract: `Features/<Module>/Contract` in the backend, `features/<module>/contract`
  in the web app (interfaces and small records, no entities). The written list of older crossings may only shrink.
- Migrations preserve data (see "Migrations" in the tech overview). One per branch: extended while the branch is
  unmerged, never changed after the merge.

## Working here
- Dev: `docker compose up -d` (PostgreSQL); Vite at http://localhost:5173 (test UI there); API at
  http://localhost:5000, usually run from Rider. Don't kill Rider's process; build with `-c Release` if the Debug bin is locked.
- Checks on the laptop (seconds): `cd ClinicHub.Web && npx tsc -b && npx eslint src`, `dotnet build ClinicHub.sln`,
  and at most the one test being written. **Every test tier runs on GitHub Actions**, never on the laptop: commit, then
  `./ci.ps1` (pushes the branch, runs the tier, waits, writes `artifacts/ci/summary.md`): `-Tier step` after
  each round, `-Tier full` (also every pull request but into `main`, "Gates" is the required check), `-Tier release`
  (+ mutation; also every pull request into `main`, which mutates only the critical files it touched), `-Mutate <files> [-Area <areas>]` (Stryker.NET on any tier). Times and jobs: `docs/testing/README.md` "Continuous
  integration". Tests use their own databases (`drags_it_*`, `drags_e2e_*`), never `drags`.
- EF commands (migrations live in `ClinicHub.Infrastructure`): always pass
  `--project ClinicHub.Infrastructure --startup-project ClinicHub.Api` (+ `--configuration Release` if Rider runs
  the API; for `dotnet ef`, `-c` means `--context`),
  e.g. `dotnet ef migrations add <Name> …`, `dotnet ef database update …`. Never regenerate migrations.
- Small fixes the user asks for may be committed on `main`; features and bug rounds live on their own branch + git
  worktree, and their sessions commit validated work there. Merging to `main` only with the user's OK, through a pull
  request. Pushing any branch but `main` is allowed for CI runs (the user's standing OK, 2026-10-23); `main` is never
  pushed directly.

## Feature workflow (agreed 2026-12-23)
A separate session for each role, under one **leading session** that writes the contract, gives each finding to whoever
fixes it, decides, and writes no code or tests. At most 10 agents at once over all of them.

| Session | Does | Doesn't |
|---|---|---|
| **Code** | The base, the code and the feature docs, a coder per track; merges the tracks; fixes the code | Write tests for its own code, or review it |
| **Tests** | The cases and the tests, from the docs and the contract; fixes the tests | Take an expected value from the code |
| **Review** | Runs CI and reads code and tests with fresh agents | Fix |
| **Trial** | Uses the app from the business docs only, in Arabic, English and on a phone | Fix |

- **Size:** about 1 day of build, at most 4 parallel tracks, one migration, about 150 new cases or fewer, mergeable to
  `main` on its own (`full` green). Bigger: split into several features.
- **Environment:** a feature branch and a worktree from `main`; each track its own worktree, branch
  `<feature>/<track>`, scratch DB `drags_<feature>_<track>` and ports. Never touch `drags`, Rider (:5000) or Vite (:5173).
  Commits: plain messages, no AI attribution. Every branch but `main` may be pushed for its CI runs (`./ci.ps1`).
- **1. Contract and base:** scope, decisions and file ownership in one contract file. The code session commits the base as
  compiled code: entities and the migration, DTOs and routes, error codes, permission keys, texts. Meanwhile the tests
  session sorts the cases (given/when/then, P0–P2, level, source), adds the edge cases (borders, empty states, double
  clicks, permissions, Arabic/RTL, phone, stale screens) and lists the existing cases that change or go.
- **2. Build:** code and tests side by side, at most 4 tracks each, then merged into the feature branch. A change of the
  contract goes through the leading session to both sides.
- **3. Review, at most three cycles:** the first two read everything, each with fresh agents; the third reads only the
  fixes and what they touch, and is skipped when the second left nothing to fix. The findings of a cycle are collected and
  fixed together, and CI runs whole in each. A bug gets a **failing test first**, then its fix. The code fixer never edits
  tests; the test fixer never edits code and changes a test only when the doc proves it wrong.
- **4. Trial,** then its findings fixed together, the whole CI again and a review of those changes only.
- **5. Prove** (gate): diff coverage of the changed code (≥ 90% lines / 85% branches), Stryker on all the new logic
  (≥ 85%; `./ci.ps1 -Mutate <files>`), and `release` green on the pull request into `main`.
- **6. Done:** a short report with an e2e screenshot gallery (Arabic, English, phone), the numbers (cases covered,
  coverage, mutation, flaky runs 0, known bugs 0) and what is not done or not checked. **The owner approves the merge**,
  not the design.
- **Test rules:** every business rule is a catalog case with a test; the feature's new and changed cases 100% covered
  (P2 included), the app's P0/P1 100%; the lowest level that proves the rule (unit → api → component → e2e); e2e for the
  P0 and P1 cases whose level includes `e2e` (one journey spec may tag several cases); `step` during the work, the whole
  e2e suite only in `full` (every tier on CI); no retries (a flaky test is a bug); axe, cut-text and RTL checks on every e2e page; known
  bugs at merge 0 unless the user defers one; `release` tier at a milestone's end.
- **Stop and ask the owner:** a business rule the docs don't settle, a change of behavior nobody asked for, something
  important or a failing test left after the third cycle, usage limits.
- Bug rounds keep their own rule: fix → independent validate + review agent → fix → second cycle → fix.
