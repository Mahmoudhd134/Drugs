# States: every page has all of these

**S1. Build the state table before the page.** For each part that gets its own data: loading, empty, error, no permission, partial, long content, weak connection. A part fails alone; the rest keeps working.

| State | Rule |
|---|---|
| **S2. First loading** | The frame and title at once. After 300 ms placeholders in the final shape (P20). After 2 seconds add «جارٍ التحميل». After 10 seconds treat it as an error. No turning circle in the middle of an empty page. |
| **S3. Loading again** | Old content stays and stays usable. A small mark says it is refreshing. Never back to placeholders. |
| **S4. Empty, first time** | One sentence that says what will be here, and the button that starts it, for who may. For others: whom to ask. In one block with `space-8` around it, at the top of where the list would start. No drawing on a page of work. |
| **S5. Empty, nothing found** | Say what was searched: «لا مريض باسم «علي حسسن»». Offer the next step with what was typed carried over. The search stays. |
| **S6. Empty because all is done** | Say it as good news in one calm line: «لا أحد ينتظر.» |
| **S7. Error in one part** | In its place: a sentence and «حاول مرة أخرى». The same height as the part had, as far as possible. |
| **S8. Error of the whole page** | The frame stays. What happened, what the person can do now, one button. Never a code or a technical word. |
| **S9. No permission** | The button, line or section isn't there, and nothing says so. Only a direct link to a page says «لا توجد صلاحية لهذه الصفحة…» with «اذهب لصفحتي». |
| **S10. Read-only** | Values as text, no fields that refuse to be typed in. If the person could expect to edit, one sentence says who edits. |
| **S11. Partial** | Show what came, and in the missing place say what is missing. A total made of partial numbers isn't shown as a total. |
| **S12. A patient's alerts late or failed** | The place is never blank: «جارٍ التحميل», and after 2 seconds «لم نستطع عرض التنبيهات. اسأل المريض قبل أي قرار. [حاول مرة أخرى]». None recorded: «لا تنبيهات مسجلة.», never «لا توجد حساسية». Who may not see alerts sees nothing about them. |
| **S13. Long content** | Test with a five-word name, a 150-letter alert, a 7-digit amount, 60 lines. **A patient's name is never cut:** it wraps. Other text may be cut to one line only if one press shows it whole. |
| **S14. Many** | 0, 1, 2, 3, 11 and 100 of everything, with the right plural in both languages. |
| **S15. No internet** | The strip of L4e: «لا يوجد إنترنت. هذه القائمة كما كانت 8:31 م. ما تضغطه الآن لا يُسجَّل.» What is on the screen stays readable. Typing goes on. Acts that need the server say they won't be sent by themselves and what to do instead. The strip leaves when the internet is back. |
| **S16. Slow answer to a press** | Within 100 ms the button shows it was pressed. After 3 seconds words say so (A15). Work goes on in the rest of the page. After 10 seconds: "we don't know" (A15), not "failed". |
| **S17. Changed elsewhere** | See A16 and L17. A thing that is gone: «هذا العنصر لم يعد موجودًا.» with a way on. |
| **S18. The theme or logo didn't come** | The page works; the clinic's letter stands where the logo would be, in the same reserved place. |

**S19. Don't show a state you can't be in.** A list with one line has no sort. A list with 5 lines has no search. A section that loaded has no "updated" note.
