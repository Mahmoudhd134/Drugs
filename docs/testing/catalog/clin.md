# CLIN — The clinic's details, its place, amounts of money

Source: [foundation tech](../../features/foundation/tech.md). All in a trial clinic unless said.

## The server

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| CLIN-001 | Given a new clinic, ordinary or trial, then it has one place, made with it, and so has the template of a new database; when making the clinic fails, neither is there | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-002 | Given clinics of before the change (ordinary, trial, suspended, deleted, the template), when the migration goes up, down and up, then each has one place and no other row or value changed | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-003 | Given the answers and screens of any clinic and of the platform, then nothing tells of a place, and an ordinary clinic's have the members of before | P1 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-004 | Given an example module that asks for the details, then the saved short name, phone, address and place; nothing saved: the three missing, never empty text; after a change the next question gets the new value | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-005 | Given an ordinary clinic, then reading and saving the details answer `notReleased` and nothing is saved | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-007 | Given a short name of 30 letters, then it is saved; 31: «اختصره إلى 30 حرفًا» at the field, nothing saved, the text stays | P0 | api+ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-008 | Given an address of 120 letters, then it is saved; 121: refused at the field, the text stays | P1 | api+ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-009 | Given a phone of 5 or 15 digits, or ٠١٠٠٠٠٠٠٠٠٩, then it is saved with 0 to 9; 4 or 16 digits, a word, or letters among the digits: «اكتب رقم الهاتف بالأرقام، من 5 إلى 15 رقمًا», nothing saved, the text stays | P0 | api+ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-010 | Given a mobile, a landline, a short number, and one with spaces, dashes or a leading +, then each is accepted by its digits | P1 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-011 | Given a value cleared, or only spaces, then it is missing again; spaces around a value don't count to its limit | P1 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-012 | Given who may choose ways of working and edit the clinic's details, then the save works; given a secretary who sends it directly, then 403 `forbidden` and nothing is saved | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-013 | Given any member of the clinic, whatever their role, then they may read the details | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-014 | Given the page, then the full name is text and can't be changed; one sent along changes nothing; after the platform changes it, the page and the bar show the new one | P0 | api+ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-015 | Given two clinics, when one saves its details, then the other's are as they were, and each reads its own | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-016 | Given two people with the page open, when one saves the phone and the other the address, then both are saved | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-017 | Given both changed the same value, one after the other or at the same moment, then the first stays, the second gets `changedByOther` and its sentence, and what they typed stays | P0 | api+ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-018 | Given the same save sent twice, then it is one change with one line of history, and the second gets the first's answer; asked whether that save was done, yes, and in another clinic no | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-021 | Given three values saved together, then one line of the change history with the person and all values before and after, in the same transaction; a value sent as it was stays out of it, and with nothing changed there is none; given the save fails, then none | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-029 | Given a changed phone, then the clinic's print template and what it prints are as before | P1 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-030 | Given what the module says on its setup line, then without a short name «الاسم المختصر ناقص. بدونه لا تُرسل رسائل للمرضى.», without a phone «رقم العيادة ناقص», without either both sentences, and with both nothing missing; neither blocks the handover, and each opens the page of the details | P0 | api+ui+e2e | [foundation tech](../../features/foundation/tech.md) |
| CLIN-031 | Given the module's part of the download, then the two names, the phone and the address, without the platform's or a doctor's words | P1 | unit | [foundation tech](../../features/foundation/tech.md) |
| CLIN-037 | Given the three values saved together when someone else has changed the second one meanwhile, before it or at the same moment, then `changedByOther`, never "already saved", none of the three is written, and "was it saved?" for that press answers no; the same press sent twice is saved once and answered as saved | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-038 | Given a short name or an address with a line break, a control character or a mark that turns the text round, then `invalidText` at its field and nothing saved; the marks that only say which way a word goes (U+200E, U+200F) are allowed; all that is wrong is answered together, in the order of the page | P1 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-039 | Given a save without its operation, with an empty one, or with nothing to save, then `invalidRequest` and nothing is saved | P1 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-040 | Given the platform team in a trial clinic, then it saves the details, and the history's line names nobody of the clinic; in an ordinary clinic `notReleased` | P1 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-041 | Given an ordinary clinic, the template or the platform, then "was it saved?" answers `notReleased`; in a trial clinic any member may ask | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-042 | Given a module that saves no pieces, a piece twice, one without a name or with one over 50 letters, or without an operation, then it throws and nothing is kept; a number that was not the last, a negative one too, is `changedByOther` | P1 | api | [foundation tech](../../features/foundation/tech.md) |

## The page

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| CLIN-006 | Given a new «عيادة النور للأمراض الجلدية», then the short name's field is empty, with «يظهر على موبايل المريض. لا تكتب التخصص.» beside it, and the full name isn't suggested | P0 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-019 | Given one or more values changed, when «احفظ» is pressed, then the window shows only those, each from and to, that it starts now, «تظهر في كل رسالة تُفتح بعد الآن. ما أُرسل لا يتغير.» and «غيّر بيانات العيادة»; a mobile stands in it in three groups and is sent without spaces; giving up saves nothing and keeps the text | P0 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-020 | Given nothing changed, when «احفظ» is pressed, then no window opens and nothing is sent | P1 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-022 | Given a save that failed, that got no answer, or without internet, then the page says which, never "saved"; the text stays, and after "we don't know" the check tells which it was; not saved: the same values go again under the same id | P0 | ui+e2e | [foundation tech](../../features/foundation/tech.md) |
| CLIN-023 | Given a permission taken away while the page is open, when they save, then nothing is saved, the page says so, and the form and the text stay | P1 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-024 | Given text that isn't saved, when the person opens another page, goes back, closes the tab, switches the clinic or logs out, then they are asked first: staying keeps the text, leaving goes on; a logout that fails: the next link asks again; the browser's Back with the window open closes the window alone, and nothing while it saves; nothing typed: no question | P1 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-025 | Given the page loads slowly, or fails, then placeholders; the error block with "Try again", never empty fields to fill; while it asks again and when it fails again the block, its button and the focus stay, and when the values come the focus goes to the heading | P1 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-026 | Given the page, then under the fields «تظهر في الرسائل. الورق المطبوع يعدّله فريق المنصة.»; no currency, no word for a place, and no line about the queue's order | P1 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-027 | Given an owner on a phone, when they open the setup line, write the three, save and confirm, then the result says it is done and the values are there after a reload | P0 | e2e | [foundation tech](../../features/foundation/tech.md) |
| CLIN-028 | Given the page and its window at 320, 390, 768 and 1366 px, in Arabic and English, then every word is whole, axe is clean, and it can be done by keyboard alone | P1 | e2e | [foundation tech](../../features/foundation/tech.md) |
| CLIN-044 | Given a save that got no answer, when "Save" is pressed without "Check now", also when nothing differs any more, then the page first asks whether it was saved. Saved: the window starts from what is saved now, or, with nothing else changed, the page says that it is saved. Not saved: the window has all of it from the old value, the same values go under the same id and others under a new one. No answer: no window, nothing is sent, and "we don't know" stays | P0 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-045 | Given a mark that turns the text round, a line break or a control character pasted into the short name or the address, then it is refused at the field before the window opens; refused by the server, the same sentence stands at the field it names; the marks that only say which way a word reads (U+200E, U+200F) are saved | P1 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-046 | Given who may not edit the details and opens their page, then the four are text, a missing one «—», without a field, "Save" or a window; who may edit has the form | P1 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-047 | Given one, two or three wrong fields, when "Save" is pressed, then the focus goes to the first and it is said at the button how many: «حقل واحد يحتاج تصحيحًا», «حقلان يحتاجان تصحيحًا», «3 حقول تحتاج تصحيحًا» | P1 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-048 | Given the page on a 390×700 phone, in Arabic and English, then "Save" is whole on the screen without scrolling, in the place of the bottom menu, and covers no field that has the focus; on the computer it stands after the fields | P1 | e2e | [foundation tech](../../features/foundation/tech.md) |

## Amounts

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| CLIN-032 | Given 300, 12.5 and 1250, then on screens «300 ج», «12.50 ج», «1,250 ج» and "EGP 300", "EGP 12.50", "EGP 1,250"; in a message and on paper «1,250 ج.م» | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| CLIN-033 | Given an amount on a screen, then a reader hears «جنيه», not the letter | P1 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-034 | Given 100 split over 3, then 33.34, 33.33, 33.33; any amount over any number adds up to itself, no part differs from another by more than a piastre; a negative amount like the positive one, with the sign on each part; over 1 the amount; over 0 it throws | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| CLIN-035 | Given 1,000 amounts of 0.10, then exactly 100, added in the application and by the database | P0 | api | [foundation tech](../../features/foundation/tech.md) |
| CLIN-036 | Given every stored amount of money, then its column is `numeric` and its type never floating point | P1 | unit | [foundation tech](../../features/foundation/tech.md) |
