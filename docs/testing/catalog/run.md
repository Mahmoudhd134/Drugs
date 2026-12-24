# RUN — The self-check, and what the browser is told of the copy

Source: [operations tech](../../features/operations/tech.md), [operations business](../../features/operations/business.md). "Yes" is `works: true` with status 200, "no" is `works: false` with status 503.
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

## The strip of a trial copy

"The strip" is «نسخة تجربة. لا تكتب فيها بيانات مريض حقيقي.» (en "Trial copy. Don't enter real patient data."). A page that isn't there is an unknown address, which opens the home page, or a clinic that doesn't exist.

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| RUN-020 | Given a trial copy, then the strip is at the top of sign-in, clinic choice, every page of the clinic, the platform, "no permission" and a page that isn't there | P0 | e2e | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
| RUN-021 | Given the strip, then nothing closes it: no button, no key, not a reload or a change of clinic | P0 | ui | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
| RUN-022 | Given a trial copy, when a prescription, a print template's test page or the page itself is printed, then the strip isn't on the paper and the paper is the same as a real copy's | P0 | e2e | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
| RUN-023 | Given 320, 390, 768 and 1366 px, in Arabic and English, scrolled to the top or to the end, also with a window, a menu, a long list, the drawer, the editor or a toast open, then the whole sentence shows, the strip covers no button or field, and nothing covers it | P0 | e2e | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
| RUN-024 | Given a real copy, then no page has the strip or an empty place for it, and nothing moves when the answer comes | P0 | e2e | [operations business «سيناريوهات الاستخدام»](../../features/operations/business.md) |
| RUN-026 | Given the answer of `GET /deployment` is late or fails, then there is no strip and no message, and sign-in works; a late answer shows the strip and loses nothing typed | P1 | ui | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
| RUN-027 | Given a screen reader, then the strip is one part of the page of its own, announced by nothing and not a new one at each page or change of clinic; axe finds nothing | P1 | ui+e2e | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
| RUN-028 | Given an ordinary and a trial clinic, then both have the strip in a trial copy and neither has it in a real copy: it follows the deployment, not the clinic | P0 | e2e | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
| RUN-029 | Given a visit, then the browser asks `GET /deployment` once: not again at another page, a change of clinic or of language | P1 | ui | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
| RUN-030 | Given clinic choice or a clinic's roles in a trial copy, longer than the screen, at 320 and 1366 px, in Arabic and English, when Tab goes to the last thing and Shift+Tab back to the first, then no stop is under the strip, also where the page scrolled for it; without the strip no page has a `scroll-padding` | P1 | e2e | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
