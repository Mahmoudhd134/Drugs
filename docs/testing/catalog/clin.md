# CLIN — The clinic's details, its place, amounts of money

Source: [foundation tech](../../features/foundation/tech.md). All in a trial clinic unless said.

## The server

| ID | Case | P | Level | Source |
|---|---|---|---|---|

## The page

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| CLIN-006 | Given a new «عيادة النور للأمراض الجلدية», then the short name's field is empty, with «يظهر على موبايل المريض. لا تكتب التخصص.» beside it, and the full name isn't suggested | P0 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-019 | Given one or more values changed, when «احفظ» is pressed, then the window shows only those, each from and to, that it starts now, «تظهر في كل رسالة تُفتح بعد الآن. ما أُرسل لا يتغير.» and «غيّر بيانات العيادة»; giving up saves nothing and keeps the text | P0 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-020 | Given nothing changed, when «احفظ» is pressed, then no window opens and nothing is sent | P1 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-022 | Given a save that failed, that got no answer, or without internet, then the page says which, never "saved"; the text stays, and after "we don't know" the check tells which it was | P0 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-023 | Given a permission taken away while the page is open, when they save, then nothing is saved, the page says so and the text stays | P1 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-024 | Given text that isn't saved, when the person leaves the page, then they are asked first; nothing typed: no question | P1 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-025 | Given the page loads slowly, or fails, then placeholders; the error block with "Try again", never empty fields to fill | P1 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-026 | Given the page, then under the fields «تظهر في الرسائل. الورق المطبوع يعدّله فريق المنصة.»; no currency, no word for a place, and no line about the queue's order | P1 | ui | [foundation tech](../../features/foundation/tech.md) |
| CLIN-027 | Given an owner on a phone, when they open the setup line, write the three, save and confirm, then the result says it is done and the values are there after a reload | P0 | e2e | [foundation tech](../../features/foundation/tech.md) |
| CLIN-028 | Given the page and its window at 320, 390, 768 and 1366 px, in Arabic and English, then every word is whole, axe is clean, and it can be done by keyboard alone | P1 | e2e | [foundation tech](../../features/foundation/tech.md) |

## Amounts

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| CLIN-032 | Given 300, 12.5 and 1250, then on screens «300 ج», «12.50 ج», «1,250 ج» and "EGP 300", "EGP 12.50", "EGP 1,250"; in a message and on paper «1,250 ج.م» | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| CLIN-033 | Given an amount on a screen, then a reader hears «جنيه», not the letter | P1 | ui | [foundation tech](../../features/foundation/tech.md) |
