# CLIN — The clinic's details, its place, amounts of money

Source: [foundation tech](../../features/foundation/tech.md). All in a trial clinic unless said.

## The server

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| CLIN-001 | Given a new clinic, ordinary or trial, then it has one place, made with it; when making the clinic fails, neither is there | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-002 | Given clinics of before the change (ordinary, trial, suspended, deleted, the template), when the migration goes up, down and up, then each has one place and no other row or value changed | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-003 | Given the answers and screens of any clinic and of the platform, then nothing tells of a place, and an ordinary clinic's have the members of before | P1 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-004 | Given an example module that asks for the details, then the saved short name, phone, address and place; nothing saved: the three missing, never empty text; after a change the next question gets the new value | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-005 | Given an ordinary clinic, then reading and saving the details answer `notReleased` and nothing is saved | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-007 | Given a short name of 30 letters, then it is saved; 31: «اختصره إلى 30 حرفًا» at the field, nothing saved, the text stays | P0 | api+ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-008 | Given an address of 120 letters, then it is saved; 121: refused at the field, the text stays | P1 | api+ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-009 | Given a phone of 5 or 15 digits, or ٠١٠٠٠٠٠٠٠٠٩, then it is saved with 0 to 9; 4 or 16 digits, or a word: «اكتب رقم الهاتف بالأرقام، من 5 إلى 15 رقمًا», nothing saved, the text stays | P0 | api+ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-010 | Given a mobile, a landline, a short number, and one with spaces, dashes or a leading +, then each is accepted by its digits | P1 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-011 | Given a value cleared, or only spaces, then it is missing again; spaces around a value don't count to its limit | P1 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-012 | Given who may choose ways of working and edit the clinic's details, then the save works; given a secretary who sends it directly, then 403 `forbidden` and nothing is saved | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-013 | Given any member of the clinic, whatever their role, then they may read the details | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-014 | Given the page, then the full name is text and can't be changed; one sent along changes nothing; after the platform changes it, the page and the bar show the new one | P0 | api+ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-015 | Given two clinics, when one saves its details, then the other's are as they were, and each reads its own | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-016 | Given two people with the page open, when one saves the phone and the other the address, then both are saved | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-017 | Given both changed the same value, one after the other or at the same moment, then the first stays, the second gets `changedByOther` and its sentence, and what they typed stays | P0 | api+ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-018 | Given the same save sent twice, then it is one change with one line of history, and the second gets the first's answer; asked whether that save was done, yes, and in another clinic no | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-021 | Given three values saved together, then one line of the change history with the person and all values before and after, in the same transaction; given the save fails, then none | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-029 | Given a changed phone, then the clinic's print template and what it prints are as before | P1 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-030 | Given what the module says on its setup line, then without a short name «الاسم المختصر ناقص. بدونه لا تُرسل رسائل للمرضى.», without a phone «رقم العيادة ناقص», with both nothing missing; neither blocks the handover | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-031 | Given the module's part of the download, then the two names, the phone and the address, without the platform's or a doctor's words | P1 | unit | [foundation tech](../../features/foundation/tech.md) |
| CLIN-037 | Given the three values saved together when someone else has changed the second one meanwhile, before it or at the same moment, then `changedByOther`, never "already saved", none of the three is written, and "was it saved?" for that press answers no; the same press sent twice is saved once and answered as saved | P0 | api | [foundation tech](../../features/foundation/tech.md) |

## The page

| ID | Case | P | Level | Source |
|---|---|---|---|---|

## Amounts

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| CLIN-034 | Given 100 split over 3, then 33.34, 33.33, 33.33; any amount over any number adds up to itself, no part differs from another by more than a piastre; over 1 the amount; over 0 it throws | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| CLIN-035 | Given 1,000 amounts of 0.10, then exactly 100, added in the application and by the database | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-036 | Given every stored amount of money, then its column is `numeric` and its type never floating point | P1 | unit | [foundation tech](../../features/foundation/tech.md) |
