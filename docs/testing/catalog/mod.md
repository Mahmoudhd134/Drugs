# MOD — Module borders

Source: [architecture § 3.7](../../design/architecture.md#module-borders). A module uses another one only through its contract; older uses are a written list that may only shrink.

## Backend (`tests/ClinicHub.UnitTests/Architecture`)

The check runs once over the real source and over small samples of two modules.

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| MOD-001 | Given the backend's source, then every use of one module by another goes through a `Contract` folder or is in the written list | P0 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-002 | Given a type of module A that uses a type of module B outside its `Contract`, not in the list, then the check fails and names both types | P0 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-003 | Given a list entry that matches no use any more (removed, renamed, misspelled), then the check fails and names it; so does one repeated | P0 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-004 | Given a listed use of B1 by A1, when A1 also uses B2, or A2 uses B1, then the check fails: an entry allows its own pair, not the two modules | P0 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-005 | Given a use only inside a method body (a local variable, a static call, `new`, a generic argument, `typeof`, `nameof`, a constant) with no `using` line, or of a type that is never written (`var`, `new()`, a member of a value handed over), then it is caught | P0 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-006 | Given a use inside a lambda, an `async` method, an iterator or a nested type, then it is caught and named by the outer type | P1 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-007 | Given a use in a signature (base type, interface, property, parameter, return type, attribute, generic constraint), then it is caught | P1 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-008 | Given module A reading a table of module B through `IAppDbContext`, also in a nested query, with none of B's types named or through `Set<T>()`, then it is caught; an entry for the entity's type does not open its table, and a navigation to B's entity is a use too | P0 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-009 | Given a module reading its own tables, then it passes | P1 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-010 | Given a use of another module's `Contract`, or of `Common`, then it passes without an entry | P1 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-011 | Given a `Contract` folder with an entity, an `IQueryable`, any other query, a class or any stored type in it (also a record, and one stored only inside another row), then the check fails: interfaces and small records only | P1 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-012 | Given a use in the module's part of Domain, Infrastructure (its folder and its entity configurations) or Api, then it is caught as in Application | P1 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-013 | Given a folder that is no module and no shared place, or a table whose entity belongs to no module (also one without a `DbSet`), then the check fails (nothing new goes unwatched) | P1 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |

## Web app (`src/test/moduleBorders.test.ts`)

The lint rule `modules/borders` over small samples, with a list of its own.

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| MOD-020 | Given a file of `features/a` that uses a file of `features/b` outside `contract`, not in the list (import, type import, re-export, `import()`, `import("…").T`, `import.meta.glob`, whatever way the path is written), then the lint fails and names the file; so does a path known only at run time; every kind of script file is checked | P0 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-021 | Given a use of another module's `contract`, of the own module, of anything outside `src/features` or of a package, then it passes; test files and files outside `src/features` are not checked | P1 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-022 | Given a listed use, then it is allowed from that file to that file only | P0 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-023 | Given a list entry whose file no longer uses its target, then the lint fails and names it; an entry whose file is gone, repeated or out of order stops the lint | P0 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
| MOD-024 | Given a comment that switches the rule off, by its name, with every other rule or by setting it, for a line or a file, then it is refused and named by its line; a comment about another rule stays | P0 | unit | [architecture § 3.7](../../design/architecture.md#module-borders) |
