# RUN — The self-check, and what the browser is told of the copy

Source: [operations tech](../../features/operations/tech.md). "Yes" is `works: true` with status 200, "no" is `works: false` with status 503.
The times (3 minutes, 30 seconds) are proven on a clock that only moves when the test moves it.

## The self-check

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| RUN-001 | Given all is well, when the address is asked without a login, then yes, no stopped part, the build's version and the time of the last check, and nothing else: no clinic, person, path, machine or setting | P0 | api | [operations tech § API](../../features/operations/tech.md#api) |
| RUN-002 | Given the database is down at the last check, then no: `data`; given it is back and the files' folder can't be written, then no: `files`; given both, then both are named; when all is back, yes | P0 | api | [operations tech § Self-check](../../features/operations/tech.md#self-check) |
| RUN-003 | Given the last result is older than 3 minutes, then no without a part, although it was yes; at exactly 3 minutes it still counts; the time of the check stays the old one | P0 | unit | [operations tech § Self-check](../../features/operations/tech.md#self-check) |
| RUN-004 | Given an attempt on one part that hasn't ended after 30 seconds, then no for that part, and the next check still starts; one that ends just before works | P0 | unit | [operations tech § Self-check](../../features/operations/tech.md#self-check) |
| RUN-005 | Given ten questions in a row, then none starts a check and all get the same time | P0 | api | [operations tech § Self-check](../../features/operations/tech.md#self-check) |
| RUN-006 | Given the application has just started and no check has ended, then no without a part, never yes | P1 | api | [operations tech § Self-check](../../features/operations/tech.md#self-check) |
| RUN-007 | Given a check fails, then the next one still runs, and a no becomes yes again on its own | P0 | unit | [operations tech § Self-check](../../features/operations/tech.md#self-check) |
| RUN-008 | Given a day of checks, then there is one row and one file of its own, `self-check.txt`, and no other table or file changes | P1 | api | [operations tech § Self-check](../../features/operations/tech.md#self-check) |
| RUN-009 | Given a part can be written but what is read back differs, then no for that part | P1 | unit+api | [operations tech § Self-check](../../features/operations/tech.md#self-check) |
| RUN-010 | Given the database is down, then the address still answers within a second, without asking the database | P0 | api | [operations tech § Self-check](../../features/operations/tech.md#self-check) |
| RUN-011 | Given the answer, then nothing may keep it (`no-store`), and the text of the error isn't in it | P1 | api | [operations tech § API](../../features/operations/tech.md#api) |
| RUN-012 | Given a trial copy or a real one, then the self-check works the same | P2 | api | [operations tech § Self-check](../../features/operations/tech.md#self-check) |
| RUN-013 | Given something else holds the check's file for a moment, then it is tried again and there is no "no: files"; held through all tries, then no for that part, and yes again once it is let go | P1 | unit | [operations tech § Self-check](../../features/operations/tech.md#self-check) |
| RUN-014 | Given a server older than PostgreSQL 15, when the application starts, then it stops with a sentence that names 15 and the server's version; 15 itself starts | P1 | unit | [tech overview § Migrations](../../tech/overview.md) |
| RUN-015 | Given a real copy that logs at Information, when the background rounds run, then none of their database commands is in the log, a request's are, and a failed round is | P1 | api | [operations tech § Work with nobody pressing](../../features/operations/tech.md#work-with-nobody-pressing) |

## What the browser is told

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| RUN-025 | Given `GET /deployment` without a login, then it says only whether this is a trial copy | P1 | api | [operations tech § API](../../features/operations/tech.md#api) |
