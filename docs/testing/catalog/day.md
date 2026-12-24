# DAY — The clinic's day, and how a day and a time are written

Source: [foundation tech](../../features/foundation/tech.md). All in a trial clinic unless said. The modules that keep sessions are examples, in the tests only.

## Which day it is

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| DAY-001 | Given a thing that follows Saturday's session of 6 PM to 1 AM, at 12:40 AM and also when it is written after the session ended, then its day is Saturday 2 January and its time stays 12:40 AM | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| DAY-002 | Given a thing that follows no session while yesterday's still runs, at 12:00 AM exactly and at 12:45, then its day is Saturday | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| DAY-003 | Given that session ended at 1:05, then at 1:10 the day is Sunday 3 January | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| DAY-004 | Given two sessions, one ended at 11 PM and one running until 1 AM, or two modules of which one says yes, then at 12:30 the clinic's day is Saturday | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| DAY-005 | Given nobody announces sessions, or everyone says that none runs, at every hour of a day, then the day is Cairo's date | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| DAY-006 | Given a module that fails or can't be built when it is asked for its sessions, then the question of the day fails, also when another module answered, the log names it, and no day is guessed | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| DAY-007 | Given the question about a moment in the past, then the modules are asked about that moment, so the day of 12:30 AM is Saturday also when asked at noon | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| DAY-008 | Given a session running in one clinic, then another clinic's day isn't moved by it | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| DAY-009 | Given a value that starts "from Sunday", then at 12:30 AM with Saturday's session running the old one holds, and from the moment that ends the new one; without a session from midnight | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| DAY-010 | Given sessions over the night the clock goes forward and the night it goes back, with one thing before and one after each change, then all four have the session's day and stand in the order they happened | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| DAY-011 | Given a session nobody closed, when the module says at 6:05 PM on Sunday that it is over, then the day is Sunday 3 January | P1 | unit | [foundation tech](../../features/foundation/tech.md) |
| DAY-017 | Given a session that began two days ago and was never closed, then it doesn't hold the day back: only yesterday's can | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| DAY-018 | Given any member of a trial clinic asks for the clinic's day, then the server's answer, whatever the device's clock; in an ordinary clinic `notReleased` | P0 | api | [foundation tech](../../features/foundation/tech.md) |

## How it is written

| ID | Case | P | Level | Source |
|---|---|---|---|---|
