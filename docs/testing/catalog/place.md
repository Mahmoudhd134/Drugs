# PLACE — Places where modules announce

Source: [foundation tech § Places](../../features/foundation/tech.md#places). The modules that announce here ("Services and prices", "Forms", "Printouts") are examples, in the tests only.
The clinic's menu, the setup page and what a place looks like on a screen come with the web part.

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PLACE-002 | Given "Forms" registered before "Services and prices", then Services comes first; also with the registration turned round | P0 | unit | [foundation tech § Places](../../features/foundation/tech.md#places) |
| PLACE-003 | Given a place where nobody announced, when it is read, then an empty answer, no error | P0 | unit | [foundation tech § Places](../../features/foundation/tech.md#places) |
| PLACE-004 | Given three announced and one throws, then the other two are there, in order, and that one is marked as failed in its own place; one line can be asked again alone | P0 | unit | [foundation tech § Places](../../features/foundation/tech.md#places) |
| PLACE-006 | Given all of them throw, then each has its own failed entry and the read still succeeds | P1 | unit | [foundation tech § Places](../../features/foundation/tech.md#places) |
| PLACE-007 | Given one fails on a database error, then those asked after it still answer from the same context, and a transaction the caller had open can still save | P0 | api | [foundation tech § Places](../../features/foundation/tech.md#places) |
| PLACE-008 | Given the request is cancelled while a place is read, then the cancellation goes up and nobody else is asked; a module that gives up by itself is a failed part | P0 | unit | [foundation tech § Places](../../features/foundation/tech.md#places) |
| PLACE-009 | Given a failed part, then the answer carries no text of the exception, and the log names the announcer | P1 | api | [foundation tech § Places](../../features/foundation/tech.md#places) |
| PLACE-010 | Given a module registered at something other than a line of the setup page, then it throws and names it; the application's own announcers are all registered | P0 | unit | [foundation tech § Places](../../features/foundation/tech.md#places) |
| PLACE-011 | Given a module is taken out, then the place has no entry for its line | P1 | unit | [foundation tech § Places](../../features/foundation/tech.md#places) |
| PLACE-012 | Given each other place (what is left in the setup, part of the download, what stays open in a person's name, fields on paper, worth a look, what is copied), then it can be read with nobody announced, and an example's announcement comes back whole, for the question asked | P1 | unit | [foundation tech § Places](../../features/foundation/tech.md#places) |
| PLACE-013 | Given two clinics, when a place is read in one, then a module's answer holds nothing of the other | P0 | api | [foundation tech § Places](../../features/foundation/tech.md#places) |
| PLACE-032 | Given a line that added something and then failed, when the caller saves, then only the caller's own is saved, in a transaction or not | P0 | api | [foundation tech § Places](../../features/foundation/tech.md#places) |
| PLACE-033 | Given a line whose module can't be built, or gives null, then it alone is failed, at its own place; asked again alone, it answers once it works | P0 | unit | [foundation tech § Places](../../features/foundation/tech.md#places) |
| PLACE-034 | Given two modules registered at one line, then it throws and names both; one registered without a line throws when the place is read | P1 | unit | [foundation tech § Places](../../features/foundation/tech.md#places) |
| PLACE-029 | Given the application's assemblies, then no example module is in them | P0 | unit | [foundation tech § Testing notes](../../features/foundation/tech.md#testing-notes) |
