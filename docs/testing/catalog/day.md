# DAY — The clinic's day, and how a day and a time are written

Source: [foundation tech](../../features/foundation/tech.md). All in a trial clinic unless said. The modules that keep sessions are examples, in the tests only.

## Which day it is

| ID | Case | P | Level | Source |
|---|---|---|---|---|

## How it is written

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| DAY-012 | Given a device in another time zone, west or east, or a day behind, when a day and a time are written, then they are Cairo's from the server's time, in winter and summer; a date without a time is never the day before | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| DAY-013 | Given Saturday 2 January, then «السبت 2 يناير» and "Saturday 2 January", with 0 to 9 in both; so for each weekday and month | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| DAY-014 | Given 26 December 2026 read in January 2027, then with its year; given Friday 1 January 2027 read on 22 December 2026, then without | P1 | unit | [foundation tech](../../features/foundation/tech.md) |
| DAY-015 | Given a coming date of another year 60 and 61 days away, then without and with its year; a past one of another year, one day ago, with it; any of this year, without | P1 | unit | [foundation tech](../../features/foundation/tech.md) |
| DAY-016 | Given a time, then «12:40 ص», «12:00 م» at noon, «12:00 ص» at midnight, "12:40 AM" in English; with a day before it «يوم السبت، 12:40 ص» | P1 | unit | [foundation tech](../../features/foundation/tech.md) |
