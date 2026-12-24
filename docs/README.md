# Documentation

Read this before changing the app. Every feature is documented twice:

- **Tech doc (English)**: how it is built (data model, API, UI components, conventions).
- **Business doc (Arabic)**: what it does for the clinic (who uses it, workflows, business rules).

```
docs/
├── README.md                  ← you are here
├── tech/
│   └── overview.md            ← architecture, stack, conventions, how to add a feature
├── business/
│   └── overview.md            ← (عربي) what the system supports today
├── design/
│   ├── platform-hld.md        ← multi-clinic platform: requirements, data model, API, delivery (MVP milestones and steps)
│   ├── architecture.md        ← backend layers, MediatR use cases, Result/Error, ProblemDetails (M1.4)
│   ├── m1.5-platform-admin.md ← design of the platform admin (M1.5)
│   ├── m1.6-test-foundation.md ← design of the automated tests (M1.6)
│   ├── ui-parts.md            ← the parts of new pages (src/ui): what each takes and does
│   ├── ui-library.md          ← the libraries behind them, and why
│   └── clinic-ui/             ← how a screen is laid out, worded and behaves: SKILL.md first
├── testing/
│   ├── README.md              ← running and writing the tests (test.ps1 tiers, reports, each test level)
│   ├── catalog/               ← every testable behavior as a case (ID, priority, level), one file per module: the source of the tests
│   ├── known-bugs.md          ← app bugs found by the tests, not fixed yet
│   └── dress-rehearsal.md     ← the production-like run before the client's acceptance test
└── features/
    ├── _template/             ← copy this folder for every new feature
    │   ├── tech.md
    │   └── business.md
    ├── clinic-scoping/        ← clinics + automatic per-clinic data isolation (M1.1)
    ├── auth/                  ← phone + OTP login, sessions, clinic contexts (M1.2)
    ├── access/                ← roles, permissions, permission checks (M1.3)
    ├── platform-admin/        ← super admin: clinics, provisioning, each clinic's roles and staff (M1.5)
    ├── dosing/                ← structured dosing (shared by drugs, protocols, prescriptions)
    ├── tapering/              ← tapering schedules (steps inside a dosing)
    ├── drugs/                 ← drug catalog
    ├── protocols/             ← protocols / treatment templates (drug groups until M1.7a)
    ├── prescription/          ← building and copying a prescription
    ├── shared-catalog/        ← the platform's shared drugs and categories
    ├── prescription-templates/ ← each clinic's print template and printing
    ├── attachments/           ← stored files, a module other features use
    ├── foundation/            ← features, permissions, acts, places and shared mechanisms
    └── operations/            ← requests to the machine, background work, self-check, the strip of a trial copy
```

## Rules for adding a feature

1. Read `tech/overview.md`, `business/overview.md` and the docs of any feature you touch.
2. Copy `features/_template/` to `features/<feature-name>/` and fill in both files.
3. Update `tech/overview.md` (API table, data model, routes) and `business/overview.md`
   (feature list) when the feature adds endpoints, tables, pages or user-visible capabilities.
4. If a change alters an existing feature's behavior, update that feature's docs in the same commit.
5. Add the feature's cases to `testing/catalog/<area>.md` (fix the changed ones) and their tests, in the same commit
   ([testing README](testing/README.md#the-test-catalog-and-traceability)).
6. UI texts and permissions have one file per module: a new module adds its own instead of growing a shared one
   ([texts](tech/overview.md#internationalization-ui-text-only), [permissions](features/access/tech.md#how-to)). One module uses
   another only through its contract ([architecture § 3.7](design/architecture.md#37-folder-structure-and-naming)).
7. One migration per branch: extend it while the branch is unmerged, never after.
8. Keep docs describing what **is** built, not plans. List gaps under "Edge cases & limitations" (tech) /
   «ما لا تدعمه الميزة حاليًا» (business).

## Current features

| Feature | Tech | Business |
|---|---|---|
| Clinic scoping | [tech](features/clinic-scoping/tech.md) | [business](features/clinic-scoping/business.md) |
| Login (phone + OTP) | [tech](features/auth/tech.md) | [business](features/auth/business.md) |
| Roles and permissions (M1.3) | [tech](features/access/tech.md) | [business](features/access/business.md) |
| Structured dosing | [tech](features/dosing/tech.md) | [business](features/dosing/business.md) |
| Tapering schedules | [tech](features/tapering/tech.md) | [business](features/tapering/business.md) |
| Drug catalog | [tech](features/drugs/tech.md) | [business](features/drugs/business.md) |
| Protocols (treatment templates; drug groups until M1.7a) | [tech](features/protocols/tech.md) | [business](features/protocols/business.md) |
| Prescription builder | [tech](features/prescription/tech.md) | [business](features/prescription/business.md) |
| Platform admin (M1.5: clinics, roles and staff; API and screens) | [tech](features/platform-admin/tech.md) | [business](features/platform-admin/business.md) |
| Shared drug catalog and categories | [tech](features/shared-catalog/tech.md) | [business](features/shared-catalog/business.md) |
| Prescription templates (print designer and printing) | [tech](features/prescription-templates/tech.md) | [business](features/prescription-templates/business.md) |
| Attachments (stored files, used by other features) | [tech](features/attachments/tech.md) | [business](features/attachments/business.md) |
| Foundation (features, permissions, acts, places, shared mechanisms) | [tech](features/foundation/tech.md) | [business](features/foundation/business.md) |
| Operations (requests to the machine, background work, self-check, trial copy) | [tech](features/operations/tech.md) | [business](features/operations/business.md) |
