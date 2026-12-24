# TPL — Prescription print templates

Sources: [design](../../design/prescription-templates.md) (§ and Dn in the Source column), [business file](../../design/prescription-templates.business.md) («…»), [contract](../../design/prescription-templates.contract.md). Step 1, the template designer with no drag; step 2, printing ([its contract](../../design/prescription-templates.step2.contract.md)); and step 3, drag, resize, snap, guides, keyboard, undo and zoom ([its design](../../design/prescription-templates.step3.md), S1–S5 and `step3.md:n` in the Source column; [its contract](../../design/prescription-templates.step3.contract.md)); and step 4, paper alignment ([its design](../../design/prescription-templates.step4.md), A1–A14, P1–P8 and § n of the step 4 sections' Source column; [its contract](../../design/prescription-templates.step4.contract.md)); each later step moves its cases here from the [test cases](../../design/prescription-templates.test-cases.md). Examples: clinics A and B; a valid layout L (A5, one prescription text, one manual input «الاسم», one full date). The rules both sides implement also have rows in `tests/fixtures/print-layout-cases.json`, run by xUnit and Vitest.

## Admin API

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-001 | Given clinic A with no template, when the super admin GETs its template, then 204 | P0 | api | § 5 |
| TPL-002 | Given L, when the super admin PUTs it for A and GETs it back, then 200 with the same page, the items in the same order and the calibration (0, 0 unless it was set) | P0 | api | § 5 |
| TPL-003 | Given A has a template, when the super admin PUTs another layout, then it replaces the first and A still has one row | P0 | api | D4 |
| TPL-004 | Given A has a template, when the super admin DELETEs it, then 204 and GET answers 204 | P0 | api | § 5 |
| TPL-005 | Given A has no template, when the super admin DELETEs, then 204 | P2 | api | § 5 |
| TPL-006 | Given templates saved for A and B, when each is read, then each answers its own layout; writing A's leaves B's unchanged | P0 | api | D4, clinic scoping |
| TPL-007 | Given a clinic-context token (the Owner's too) or no token, when it calls any admin template route, then 403 `forbidden` or 401 | P0 | api | D5 |
| TPL-008 | Given a missing, deleted or template clinic id, when the super admin calls any admin template route, then 404 `notFound` | P0 | api | § 5 |
| TPL-009 | Given a suspended clinic, when the super admin saves its template, then 200 | P2 | api | § 5 |
| TPL-010 | Given a new clinic created from the template clinic, when its template is read, then 204 | P1 | api | D6 |

## Validation (server)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-020 | Given a layout with no prescription text or with two, when saved, then 400 `templateTextCount` and nothing is stored | P0 | unit+api | D7, § 3 |
| TPL-021 | Given an unknown `kind`, an unknown `function`, an unknown `schemaVersion` or a duplicate item id, when saved, then 400 `templateLayoutInvalid` | P1 | unit+api | § 5 |
| TPL-022 | Given a selectable-later kind (`internalData`, `expression`), when saved, then 400 `templateLayoutInvalid` | P1 | unit | § 3 |
| TPL-023 | Given A5 or A4 with sizes that don't match them, an unknown size, or a custom size outside 50–420 × 50–600 mm (49, 50, 420, 421 and 49, 50, 600, 601), when saved, then outside values are 400 `templatePageInvalid` and the borders pass | P1 | unit | § 3, D13 |
| TPL-024 | Given an item ending exactly on the sheet's edge, then it passes; 0.1 mm past the edge, or a negative X or Y, then 400 `templateItemOutsidePage` | P1 | unit | § 3 |
| TPL-025 | Given width 4.9 / 5, height 3.9 / 4, prescription text height 19.9 / 20, then below 400 `templateItemSizeInvalid` and at the limit it passes | P1 | unit | § 3 |
| TPL-026 | Given font size 5.9 / 6 / 36 / 36.1, then outside is 400 `templateFontSizeInvalid` and the borders pass | P1 | unit | D15 |
| TPL-027 | Given an empty or only-spaces name on a manual input or function, then 400 `nameRequired` | P1 | unit | § 3, § 5 |
| TPL-028 | Given a name of 60 and of 61 characters, then 61 is 400 `nameTooLong` | P2 | unit | § 3, § 5 |
| TPL-029 | Given two items named «الاسم» and « الاسم », or "Age" and "age", then 400 `templateItemNameTaken` on the later one; the designer's marking of both sits outside `validateLayout` (TPL-722) | P1 | unit | § 3 |
| TPL-030 | Given static text empty or only spaces, then 400 `templateStaticTextRequired`; 1,000 characters pass and 1,001 are 400 `templateStaticTextTooLong`; line breaks are kept | P1 | unit | D9 |
| TPL-031 | Given 50 items pass, and 51 are 400 `templateTooManyItems` | P2 | unit | § 3 |
| TPL-032 | Given a name with a bidi override or control character, then 400 `nameInvalid`; given static text with one (a line break or tab excepted), then 400 `invalidText` | P1 | unit | § 5 |
| TPL-033 | Given a body that isn't a layout (malformed JSON, missing `page`), then 400 `invalidRequest` | P2 | api | Errors |

## Designer

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-040 | Given a clinic page, when the super admin opens it, then the tab «قالب الطباعة» is listed after Staff and opens at its own URL | P1 | ui | § 6 |
| TPL-041 | Given no template, when the tab opens, then the empty state with «إنشاء قالب»; pressing it shows an A5 sheet holding only the prescription text, calibration 0, 0, not saved yet | P0 | ui | § 6 |
| TPL-042 | Given the panel, then it lists manual input, the six functions and static text, and internal data and JS expression dimmed, not addable, with an explanation | P0 | ui | D8, § 3 |
| TPL-043 | Given the panel, when an item is clicked, then it appears on the sheet, selected, with its config in the item's section, open (TPL-730), and its type shown as information, not as a control | P0 | ui | D8 |
| TPL-044 | Given a selected item, when its X, Y, width, height or font size is typed, then the sheet updates at once (the true scale: TPL-228) | P0 | ui | § 3 |
| TPL-045 | Given the prescription text selected, then the config has no name and no remove action | P1 | ui | D7 |
| TPL-046 | Given a manual input selected, when it's removed, then it leaves the sheet and the selection clears | P1 | ui | § 3 |
| TPL-047 | Given A5, when A4 or custom is chosen, then the sheet resizes, items keep their mm; going to a smaller size moves any item that would fall off back onto the sheet | P1 | ui | D13 |
| TPL-048 | Given invalid values (each rule of TPL-023–031), when Save is pressed, then the messages show on the selected item's fields (TPL-238), no request is sent, and the rules match the server's (shared cases) | P1 | ui | § 5 |
| TPL-049 | Given a valid layout, when Save is pressed twice quickly, then one request and one «تم حفظ القالب» | P1 | ui | double clicks |
| TPL-050 | Given unsaved changes, when closing or reloading the page, then the browser's prompt shows; after a save it doesn't. Exits inside the app: TPL-232, TPL-247, TPL-248 | P1 | ui | D16 |
| TPL-051 | Given a saved template, when the page reloads, then the sheet shows it as saved, in order | P0 | e2e | § 5 |
| TPL-052 | Given a saved template, when «حذف» is confirmed, then the empty state shows; Cancel keeps it; a destructive dialog starts on Cancel | P1 | ui | «القواعد» |
| TPL-053 | Given a width below 900 px (899), then the tab shows «افتح هذه الصفحة من جهاز كمبيوتر.» and no designer; at 900 the designer, the panel and settings sharing a column beside the sheet (TPL-714), the sheet's section open (TPL-736) | P1 | ui+e2e | D12, [contract](../../design/prescription-templates.step4.contract.md) § 4.3.1 |
| TPL-054 | Given Arabic and English UI at 100% zoom, then the X and Y mean the same physical place in both; the panel and config flip with the language and the sheet does not | P1 | e2e | § 3 |
| TPL-055 | Given names and static text in Arabic and in English, then each shows in its own direction on the sheet and in the config | P2 | ui | § 3 |
| TPL-056 | Given the designer in Arabic, English, and at desktop width, then axe and the cut-text check pass | P1 | e2e | test rules |
| TPL-057 | Given every control of the designer, then each has an accessible name, and an item can be added, selected and placed with the keyboard alone | P1 | ui | a11y |
| TPL-058 | Given a saved template, when a save fails with a network error or 500, then the error message shows, the edits stay on screen and Save works again | P1 | ui | dialogs contract |

## Edge cases

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-200 | Given a database at the migration before it, when `AddPrescriptionTemplates` runs up, down and up, then the table exists with `Layout` of type `text` and a unique `ClinicId`, and no other table's rows change | P1 | api | D2, § 5 |
| TPL-201 | Given a saved template, when it's saved again after the clock advances, then the same row `Id` and `CreatedAt`, and `UpdatedAt` moves | P2 | api | § 5 |
| TPL-202 | Given A has a valid template, when an invalid layout is PUT (any `template*` code), then 400 and GET still answers the earlier layout unchanged | P1 | api | § 5 |
| TPL-203 | Given an item carrying an extra property (`"script": "x"`) or another kind's field (`text` or `align` on a prescription text, `name` on a static text), when saved, then GET answers without them: only the DTO's fields are stored | P1 | api | § 5 |
| TPL-204 | Given a wrong type (`fontSizePt: "big"`, `xMm: "a"`, `items: "x"`), when saved, then 400 `invalidRequest` naming the field, and a stored template is unchanged. An unknown `kind` stays `templateLayoutInvalid` (TPL-021), so `kind` can't be a binding error | P2 | api | ERR-011, § 5 |
| TPL-205 | Given a malformed body, when sent for a missing clinic, then 404 `notFound`; when sent with a clinic-context token, then 403 `forbidden` | P2 | api | platform-admin tech (`AdminClinicFilter`), ACC-033 |
| TPL-206 | Given A has a template, when A is suspended and activated, then the template is unchanged; while suspended, the super admin's GET answers 200 and DELETE 204 | P2 | api | § 5 |
| TPL-207 | Given two windows with the same template open, when window 1 saves and window 2 then saves its older copy, then 200 with no conflict message and GET answers window 2's | P2 | ui | business file, § 5 |
| TPL-208 | Given two items with the same box, when saved, then 200 and both stay | P1 | unit | business file, § 3 |
| TPL-209 | Given 12.34 in a position or size, then the request holds and GET answers 12.3; the server applies the same rule to a body sent with 12.34 | P1 | unit+ui | § 5 |
| TPL-210 | Given a custom page 210.1 mm wide and an item at X 0.3, width 209.8 (as doubles the sum is 210.10000000000002), then it passes on the server and in `layout.ts`; X 0.4 is refused on both | P2 | unit | § 3 |
| TPL-211 | Given a name of only invisible format characters (zero-width space), then `nameRequired`; with U+200E, U+200F, U+061C or ZWNJ inside (pasted Arabic), then it passes; with U+202A-U+202E or U+2066-U+2069 inside, then `nameInvalid` | P1 | unit | § 5, `ValidationExtensions.cs:19-34` |
| TPL-212 | Given static text pasted with `\r\n` line breaks, or with a tab, then the line breaks are kept and the save doesn't answer `invalidText` for them | P2 | unit | D9, `ValidationExtensions.cs:36-39` |
| TPL-213 | Given a name of 60 characters with spaces around it, then it passes and GET answers it trimmed | P2 | unit | § 3 |
| TPL-214 | Given `items: []` or missing, then `templateTextCount`; an item with a missing or empty `id`, then `templateLayoutInvalid` | P2 | unit | § 5 |
| TPL-215 | Given the tab loading, then a progress indicator and no empty state; given its GET failing with 500, then «تعذّر تحميل البيانات.» with Retry and no «إنشاء قالب», so a saved template can't be replaced by a blank sheet | P0 | ui | § 6, ADM-097 |
| TPL-216 | Given A5, when each kind is added, then its box is inside the sheet and within the minimum sizes, its font size 11, and it passes `layout.ts`'s size, position and font rules with no edit | P1 | ui | business file, § 3 |
| TPL-217 | Given a custom 50 × 50 mm page, when each kind is added, then its box is inside the sheet (the prescription text's height at least 20 mm) | P2 | ui | § 3 |
| TPL-218 | Given two «التاريخ الكامل», or two manual inputs, added in a row, then the second starts with a distinct name («التاريخ الكامل 2») | P1 | ui | § 3 |
| TPL-219 | Given two items on the sheet, when the other one is clicked, then it becomes selected and the config shows its X, Y, width, height, font size and name or text; a changed name or static text shows on the sheet at once | P0 | ui | business file |
| TPL-220 | Given each kind selected, then the config holds: text: geometry + font, no alignment (TPL-742); manual input and function: name + geometry + font + alignment; static: text + geometry + font + alignment, no name. Enter in the static text field adds a line and doesn't save | P1 | ui | § 3, D9 |
| TPL-221 | Given a custom width being typed through a valid value on its way (`50`, then `500`), when the typing ends at 500, then no item has been moved | P1 | ui | business file |
| TPL-222 | Given an item wider or taller than the new page (a 180 mm text box on A4, going to A5), when the size changes, then the item ends fully inside, its size reduced only as far as needed and never below the minimums, and the layout saves | P1 | unit+ui | business file |
| TPL-223 | Given A4 and an item at X 140, width 20, when A5 is chosen, then X is 128 and its width stays; items already inside don't move; going back to A4 doesn't restore the old X | P1 | unit | business file |
| TPL-224 | Given a number field emptied, or given a negative or off-sheet value, then the field shows its message, the item isn't silently corrected, and Save sends nothing; a leading `+` or `−` is a sign, so `+1` isn't refused (TPL-700) | P1 | ui | TPL-048, § 3 |
| TPL-225 | Given the Arabic UI, when `12.5`, `12,5`, «١٢٫٥» and `+12.5` are typed in a mm field, then each is 12.5, never 125 or 0 | P1 | e2e | § 3, `DosingFields.tsx:106` |
| TPL-226 | Given the Arabic UI, then the mm fields are left to right, and X still means from the left edge | P2 | ui | § 3 |
| TPL-227 | Given a custom 420 × 600 mm page at 1280 px and 100% zoom, then the sheet scrolls inside its own area, the panels stay reachable, an item at the far corner can be reached and selected, and the page has no horizontal scroll | P1 | e2e | § 3, test rules |
| TPL-228 | Given an item of 50 × 20 mm at 100% zoom, then its box measures the same in the designer and in print layout, within 0.1 mm | P1 | e2e | § 6 |
| TPL-229 | Given unsaved edits, when the window narrows below 900 px and widens again, then the edits are still there and still count as unsaved | P2 | ui | D12 |
| TPL-230 | Given «إنشاء قالب» pressed and nothing saved, when leaving or reloading, then the unsaved warning shows; after confirming, the empty state returns and GET answers 204 | P1 | ui | § 6 |
| TPL-231 | Given a new sheet not saved yet, then no «حذف»; once saved, it shows | P2 | ui | business file |
| TPL-232 | Given unsaved changes, when the header's Back, another clinic tab, a sidebar entry or the logo is used, then «لديك تغييرات لم تُحفظ. هل تريد الخروج؟» asks; staying keeps the edits, leaving drops them. A reload or closing the page shows the browser's prompt | P1 | ui+e2e | D16 |
| TPL-247 | Given unsaved changes, when the browser's Back or Forward is used, then the same question asks; staying keeps the URL, the screen and the edits | P1 | e2e | D16 |
| TPL-248 | Given unsaved changes, when switching clinic or logging out from the user menu, or using «تعديل العيادة النموذجية» in the sidebar, then the question asks first; staying does none of them and keeps the edits | P1 | ui+e2e | D16 |
| TPL-249 | Given unsaved changes and the session or the context lost (a forced move), then no question blocks it: the move's own message shows | P1 | ui | D16 |
| TPL-250 | Given the data router, then deep links, reloads on a nested route, redirects and browser Back still work for a clinic user and the super admin | P0 | e2e | § 6 |
| TPL-233 | Given a value changed and typed back, when leaving, then no warning | P2 | ui | § 6, GRP-091 |
| TPL-234 | Given unsaved edits, when the UI language changes, then the edits stay and the sheet doesn't mirror | P2 | ui | § 3 |
| TPL-235 | Given the clinic deleted meanwhile, when Save answers 404, then a message and the page's "Clinic not found" state | P1 | ui | § 5, `api/dataScope.ts` |
| TPL-236 | Given a 400 from the server on a rule the screen passed (old SPA, new rule), then its message shows, the edits stay and Save works again | P2 | ui | § 5 |
| TPL-237 | Given 50 items, when another is added, then there is no 51st and a message or a disabled panel says why | P2 | ui | § 3 |
| TPL-238 | Given an invalid item that isn't selected, when Save is pressed, then that item gets selected, the item's section opens (TPL-732) and its field shows the message, since the config shows one item only | P1 | ui | TPL-048 |
| TPL-239 | Given a 60-character unbroken name and a 1,000-character static text in a small box, then the config wraps the static text; the name stays one line, scrolling inside its field; the sheet shows them past the box, unclipped, and the page has no horizontal scroll | P1 | e2e | § 4.5, § 6 |
| TPL-240 | Given the panel, when an item is double-clicked, then one item is added, as on the prescription page (`event.detail > 1`) | P1 | ui | double clicks, RX-012 |
| TPL-241 | Given «إنشاء قالب» double-clicked, then one new sheet; given the delete confirm double-clicked, then one DELETE and no error toast | P2 | ui | UX-028 |
| TPL-242 | Given a save in flight, when a field is edited before the answer, then the edit stays and the screen still counts as unsaved | P2 | ui | § 6 |
| TPL-243 | Given each case, then the exact texts in both languages: «لا يوجد قالب طباعة لهذه العيادة.», «حذف قالب الطباعة؟ سيختفي زر «طباعة» من العيادة، ولا يمكن التراجع عن ذلك.», «الاسم مطلوب.», «هذا الاسم مستخدم في عنصر آخر.», «الاسم طويل جدًا.», «اكتب النص.», «العنصر خارج حدود الورقة.» (English texts in the contract) | P1 | ui | «الرسائل» |
| TPL-244 | Given every new `template*` code, then `errors.<code>` is in the English and the Arabic texts | P1 | unit | § 5, ERR-030 |
| TPL-245 | Given clinic A's designer with unsaved edits, when going to clinic B's tab by history, then none of A's sheet, selection or edits shows under B | P1 | ui | ADM-100, `ClinicPage.tsx:87` |
| TPL-246 | Given 375 px in both languages, then the four clinic tabs are reachable, the message wraps, and the page has no horizontal scroll | P1 | e2e | D12, ADM-283 |
| TPL-251 | Given a saved custom template, when a new sheet width is typed and the focus stays in the field (not committed yet; the height the same), then the screen counts as unsaved: Save is enabled, `beforeunload` is prevented and leaving through a tab or link asks the question; pressing Save commits the size and saves in one press: one PUT holding the new width, «تم حفظ القالب» and no «تم حذف». Typed back to the committed number, it counts as clean again, no question. The sheet still doesn't resize per keystroke and no item moves until the commit (TPL-221) | P1 | ui+e2e | D16 |
| TPL-252 | Given a huge value such as `1e26`, then `formatMm` writes it in plain digits, never an exponent | P2 | unit | § 3 |
| TPL-253 | Given an item added whose box lies outside the sheet area's view, then its box is scrolled into view (`block` and `inline` `nearest`) and the focus stays on the panel entry | P2 | ui | D8 |

## Printing: clinic read route and the button

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-100 | Given a template, when a user with `prescriptions.create` GETs `/prescription-template`, then 200 with it; with no template, 204 | P0 | api | § 5 |
| TPL-101 | Given a user without `prescriptions.create`, or a platform token, then 403 `forbidden` | P0 | api | § 5, access |
| TPL-102 | Given clinic B's user, when reading, then B's template only; the route takes no clinic id | P0 | api | clinic scoping |
| TPL-103 | Given a clinic with no template, then no Print button in the panel or the editor, and Copy and «تعديل ونسخ» work as before | P0 | ui+e2e | D6 |
| TPL-104 | Given a template and no lines, then Print beside Copy shows disabled, without a tooltip, like Copy | P1 | ui | § 4 |
| TPL-105 | Given the read that fails when the page opens, then no Print button shows until the page is opened again, and the page works | P1 | ui | § 4 |

## Printing: pop-up

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-110 | Given manual inputs «الاسم» and «السن», when Print is pressed, then the pop-up shows both in template order, labelled by their names, empty, focus on the first | P0 | ui | § 4 |
| TPL-111 | Given a template with no manual input, when Print is pressed, then no pop-up and the print starts | P1 | ui | § 4 |
| TPL-112 | Given the pop-up, when fields are left empty and Print is confirmed, then it prints, with those spaces blank | P0 | ui+e2e | D10 |
| TPL-113 | Given the pop-up, when Cancel or Esc, then nothing prints; opening again shows it empty | P1 | ui | § 4 |
| TPL-114 | Given a value of 200 characters passes; 201 can't be typed. A pasted line break becomes a space | P2 | ui | § 3 |
| TPL-115 | Given values typed and printed, when Print is pressed again, then the fields are empty, and nothing was written to storage | P1 | ui | § 4 |
| TPL-116 | Given the pop-up, when confirm is pressed twice quickly, then `window.print` is called once | P1 | ui | double clicks |
| TPL-117 | Given the pop-up on a phone, then it fits at 375 px, its fields are reachable and text isn't cut | P1 | e2e | D12 |

## Printing: the printed sheet

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-120 | Given A5, A4 and a custom template, when printed (`page.pdf` with `preferCSSPageSize`), then the PDF page is that size within 1 pt (A5: about 420 × 595 pt) with no margin | P0 | e2e | D13, § 4 |
| TPL-121 | Given an item at X, Y, width, height, when the sheet is laid out for print, then its box is at those mm within 0.1 mm, in Arabic and in English UI | P0 | e2e | § 3 |
| TPL-122 | Given print media, then only the sheet shows: no app bar, sidebar, buttons, dialog, backdrop or toast; after printing, the app is back and the print root is gone | P0 | e2e | § 4 |
| TPL-123 | Given two drugs, when Print beside Copy, then the text equals the Copy text: names bold, dosing sentences, notes, in the prescription's order | P0 | unit+e2e | D7 |
| TPL-124 | Given the editor with a changed word, bold and a list, when Print in the editor, then the edited text prints with them; the lines themselves are unchanged | P0 | e2e | D7 |
| TPL-125 | Given edits in the editor, when closed without printing and Print beside Copy is pressed, then the generated text prints: edits aren't kept | P1 | ui | D7 |
| TPL-126 | Given a mixed line «أموكسيسيلين Amoxicillin 500mg مرتين يوميًا (2×) لمدة 7 أيام», then letters are joined and the order is right in the print layout | P0 | e2e | research |
| TPL-127 | Given each function, then its value is as in § 3 for a frozen clock (midnight, noon, one-digit day, Friday), in Arabic with Latin digits, whatever the UI language | P1 | unit | D11 |
| TPL-128 | Given static text with line breaks, then each prints on its own line | P1 | e2e | D9 |
| TPL-129 | Given a font size per item, then each prints at its own size | P1 | e2e | D15 |
| TPL-130 | Given the sheet's font under its own family name, then it's loaded from the app, in regular and bold, before `window.print`, with Google Fonts blocked | P1 | e2e | D15, § 6 |
| TPL-131 | Given a value longer than its box, then it wraps and shows past the box, cut only at the sheet's edge | P1 | e2e | § 4 |
| TPL-132 | Given a function's name or a manual input's name, then on a real print neither prints: only values (a test print's sample is a manual input's name: TPL-638) | P1 | ui | § 3 |
| TPL-133 | Given HTML in a drug name, a note or the editor (a script, an image with `onerror`), then it prints as text or is removed and nothing runs | P0 | unit+e2e | § 4 |

## Printing: continuation pages

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-140 | Given text that fits exactly, then one page; one line more, then two | P0 | unit+e2e | D14 |
| TPL-141 | Given a prescription of 40 drugs, then every drug's text appears exactly once across the pages and none is cut | P0 | unit+e2e | § 4 |
| TPL-142 | Given a continuation page, then every other item repeats in the same place with the same value | P0 | unit+e2e | D14 |
| TPL-143 | Given a drug that doesn't fit the rest of the box but fits a box, then it moves whole to the next page | P1 | unit+e2e | § 4 |
| TPL-144 | Given a paragraph taller than the box (a long note), then it splits between words and nothing is lost | P1 | unit+e2e | § 4 |
| TPL-147 | Given the editor's HTML (Quill makes each line its own paragraph), then a drug's lines between blank paragraphs still move as one when they fit a box | P1 | unit+e2e | § 4 |
| TPL-145 | Given a one-page prescription, then on a real print the page number prints nothing; with three pages it prints 1/3, 2/3, 3/3 (a test print's is always 2/3: TPL-638) | P1 | unit+e2e | D14 |

## Printing: staying current

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-150 | Given a template changed after the page loaded, when Print is pressed, then the new one is used | P1 | ui | § 4 |
| TPL-151 | Given a template removed after the page loaded, when Print is pressed, then «لم يعد لهذه العيادة قالب طباعة.», nothing prints and the button disappears | P1 | ui | § 4 |
| TPL-152 | Given the network failing when Print is pressed, then the error message shows and nothing prints | P1 | ui | § 4 |
| TPL-153 | Given a clinic switched, then the Print button follows the new clinic's template, never the old one | P0 | e2e | clinic scoping |

## Printing: checked by hand

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-190 | Given a real printer and a pre-printed A5 sheet at 100%, after calibration, then every item is within 1 mm of its place, measured with a ruler | P0 | manual | § 8 |
| TPL-191 | Given a real phone and a printer, then the prescription prints with text intact; record the offset | P1 | manual | D12 |

## Printing: edge cases

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-300 | Given `GET /prescription-template`, then a no-context token 403 `forbidden`; deactivated or removed staff 403 `noAccess`; a suspended clinic 403 `clinicSuspended`; a deleted clinic 403 `noAccess`; a role with only `drugs.list` 403 `forbidden` | P1 | api | ACC-035 to ACC-039, access |
| TPL-301 | Given the super admin in the template clinic's context, when GET is called, then 204: the template clinic can never hold one | P2 | api | § 5, D6 |
| TPL-302 | Given the page opened once, then a template saved, when the user goes to `/drugs` and back within 30 s, or reloads, then Print shows | P1 | ui | business file, `AppProviders.tsx:40` |
| TPL-303 | Given the page left open and a template saved meanwhile, then no Print until the page is opened again, and nothing breaks | P2 | ui | business file |
| TPL-304 | Given the editor with everything deleted, or only spaces, or one empty list item, then Print in the editor is disabled; typing a letter enables it; the editor's Copy behaves as today | P1 | ui | § 4.1, `prescriptionText.ts:67`, `EditorContent.tsx:78` |
| TPL-305 | Given a template, at 375, 600, 900 and 1280 px in both languages, then the panel's three buttons and the editor's Close, Print and Copy fit, with no cut or overlap | P1 | e2e | D12, UX-004 |
| TPL-306 | Given a Print flow, then «اطبع بمقياس 100% دون «ملاءمة للصفحة».» shows: in the pop-up, and beside Print when there's no pop-up | P1 | ui | business file, § 4.6 |
| TPL-307 | Given Print double-clicked, then one template request and one `window.print`, or one pop-up that stays open; a click while the read is pending does nothing | P1 | ui | double clicks |
| TPL-308 | Given the pop-up with typed values, when clicking outside, then it stays, with the values, like the protocol dialogs | P1 | ui | RX-022 |
| TPL-309 | Given the pop-up opened from the editor, when Esc or Cancel, then only the pop-up closes; the editor stays with its edits and the focus returns to its Print | P1 | ui | § 4.3, D7 |
| TPL-310 | Given a pop-up field, when Enter is pressed, then the print is confirmed, same as the button | P2 | ui | UX-022 |
| TPL-311 | Given a template of 49 manual inputs, then all show in order, inside a scrolling content, with the buttons outside it | P2 | ui | § 3, `DialogForm` |
| TPL-312 | Given a pop-up field, when Arabic is typed in the English UI, or the reverse, then the text keeps its own direction, and so does the label | P2 | ui | I18N-018 |
| TPL-313 | Given a manual value or static text such as `<img src=x onerror=…>` or `<b>x</b>`, then it prints literally as text, no element is created and nothing runs | P0 | ui | § 8 |
| TPL-314 | Given a value of only spaces, or with spaces around it, then it prints blank, or trimmed | P2 | ui | D10 |
| TPL-315 | Given the template changed after the pop-up opened, when confirmed, then the copy read at the click prints, and confirming sends no request | P2 | ui | § 4.2 |
| TPL-316 | Given a frozen clock, the pop-up opened at 23:59 and confirmed at 00:01, then the date is the new day and the time `12:01 ص`; with no pop-up, the time of the click; every page has that value | P1 | ui | business file, § 3 |
| TPL-317 | Given the browser's locale `en-US`, `fr-FR` or `ar-SA`, then the values are still Gregorian with Latin digits (`5 نوفمبر 2026`), and each string equals § 3's character for character, with no U+200F or U+202F from `Intl` | P1 | unit | D11, § 3 |
| TPL-318 | Given print layout, then `2026-11-05T14:30` and `2/3` read left to right inside the sheet, whatever the UI language | P1 | e2e | § 3 |
| TPL-319 | Given the browser's dialog cancelled (`afterprint` with nothing printed), then the app is back, the lines and any editor edits unchanged, no toast, no write request; Print works again and the pop-up starts empty | P1 | ui | § 4.3, D7 |
| TPL-320 | Given `afterprint` never fired, when Print is used again, then one print element and one `@page` rule, the new values and text, `window.print` called again | P1 | ui | § 4.4 |
| TPL-321 | Given the print element present (`afterprint` not fired), then at 1280 and 375 px nothing of it shows on screen, no horizontal scroll, nothing inside it takes the focus, and axe passes | P1 | e2e | § 4.4 |
| TPL-322 | Given `window.print` returning at once (some phone browsers), then the print element stays until `afterprint` or the next print, so the page isn't emptied before it prints | P1 | ui | D12, § 4.4 |
| TPL-323 | Given a printed prescription and `afterprint` fired, or a clinic with no template, when the browser's own Ctrl+P is used (print media), then the app shows as it does today, not a blank page, not the last patient's sheet, and no leftover `@page` size | P1 | e2e | D6 |
| TPL-324 | Given Print in the editor, when the print ends, then the editor stays open with its edits, and printing again uses them | P1 | ui | D7 |
| TPL-325 | Given Print in the editor through the pop-up, with a three-page text, then the PDF has three pages holding only the sheet: no dialog, backdrop, toast or tooltip | P0 | e2e | § 4.4, D14 |
| TPL-326 | Given edited text ending in many empty lines, then they make no sheet of their own and the page number doesn't count one; a continuation page doesn't start with a blank line | P1 | unit+e2e | § 4.5 |
| TPL-327 | Given a numbered list of 30 items crossing pages, then the numbers continue, each item appears once; the same count of pages whether or not the editor (and its CSS) was opened before | P1 | unit+e2e | § 4, D14 |
| TPL-328 | Given editor HTML using every toolbar format (bold, italic, underline, both lists, direction, all alignments, indent) and `<strong dir="ltr">`, then cleaning keeps each, and the result equals `htmlForPaste` on those parts | P1 | unit | § 4, `prescriptionText.ts:45,86-100` |
| TPL-329 | Given pasted content with an image, a link, a color, a font family or size, or `position: fixed`, then the text stays, the image is gone and never requested, the font and size are the template's | P1 | unit | D15, § 4, `QuillEditor.tsx:53` |
| TPL-330 | Given a line with «لا توجد جرعة محددة» or «معطّل من الإدارة» on screen, then neither prints | P1 | unit | prescription business, RX-107 |
| TPL-331 | Given the font file failing to load (route aborted), then the print still runs once with the fallback font, no text lost, and the app stays usable | P1 | e2e | § 6 |
| TPL-332 | Given the font file delayed by 2 s, then `window.print` isn't called before it has loaded | P1 | e2e | § 4.4 |
| TPL-333 | Given custom 420 × 600 mm and a landscape 210 × 148 mm, then the PDF page is that size and orientation, with items in place | P1 | e2e | D13 |
| TPL-334 | Given a custom page larger than the paper in a real printer, then record what the browser does (scale, cut); nothing is promised | P2 | manual | § 8 |
| TPL-335 | Given a 20 mm box at 36 pt and 40 drugs, then the print ends within the test's time, the page number shows three-digit values if reached, each page has all items, each drug appears once. Replaces TPL-146, which as P2 e2e would never run | P1 | unit+e2e | D14, README |
| TPL-336 | Given a 20 mm box at 36 pt, then each line shows whole, none clipped by the box's edge | P1 | e2e | § 3 |
| TPL-337 | Given the same long text, then the Arabic and the English UI give the same page count and the same text on each page (column flow must not follow the UI's direction) | P1 | e2e | § 3, § 4 |
| TPL-338 | Given the English UI, then the printed text and values are Arabic, right to left, on a sheet that doesn't mirror | P1 | e2e | D7, D11, RX-072 |
| TPL-339 | Given an item at the sheet's bottom with a value too long for its box, then no extra page appears and the PDF's page count is unchanged | P1 | e2e | § 4.5 |
| TPL-340 | Given a 256-character unbroken drug name, then it wraps inside the prescription box, appears once, and doesn't spill into the next page's column | P1 | unit+e2e | § 8, UX-009 |
| TPL-341 | Given a read in flight or the pop-up open, when another tab's switch or logout reaches this tab (the page re-mounts or goes to login), then nothing prints, the pop-up is gone and the other clinic never shows it | P1 | ui | § 4.2, AUTH-197, `client.ts:73` |
| TPL-342 | Given an expired access token at Print, then the refresh and replay run and the flow continues once; given the refresh failing, then login, nothing prints, and the lines are still there after logging in | P1 | ui | § 4.2, `client.ts:64-77` |
| TPL-343 | Given 403 at Print (`forbidden`, or `clinicSuspended` after the replay), then one message only (the query cache already toasts a 403), nothing prints, `/me` reloads | P1 | ui | `AppProviders.tsx:25-34` |
| TPL-344 | Given a failed read at Print, when the network returns and Print is pressed, then it works, and the button never stayed stuck | P2 | ui | § 4.2 |
| TPL-345 | Given the editor open and the template removed, when Print there, then the message, Print gone from the editor and the panel, the editor stays with its edits and Copy works | P1 | ui | § 4.2, D7 |
| TPL-346 | Given 375 px and no manual input, when Print, then `window.print` runs and the PDF page is the template's size with items at their mm | P1 | e2e | D12 |
| TPL-347 | Given real Chrome on Windows, then the dialog's preview shows the template's size, no browser header or footer at margin none; Cancel returns to the app | P1 | manual | § 8 |
| TPL-348 | Given the pop-up and the page with Print in Arabic, in English and on a phone, then axe and the cut-text check pass | P1 | e2e | test rules |
| TPL-349 | Given a drug named `5-FU 1%` or `ALEMOX 1 GM 12 F.C.TABS.`, when printed from the editor with no edit, then it reads in that order, at the right of the box; a line holding both scripts doesn't change | P0 | unit+e2e | User, 2026-11-05 (F1) |
| TPL-350 | Given a static text `Dr. Ahmed`, `دكتور أحمد`, `Consultant` on three lines, then each line keeps its own reading direction, aligned by the item's alignment (right by default) | P1 | unit+e2e | Business file (F5) |
| TPL-351 | Given repeated spaces and a tab typed in the editor, when printed, then they print as typed, and every sheet's text stays inside its box: the page breaks were measured with them | P1 | ui+e2e | User, 2026-11-05 |

## Designer: drag, resize, keyboard, undo and zoom (step 3)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-400 | Given the panel, when a manual input is dragged onto the sheet and dropped, then exactly one is added where dropped, in mm, selected, inside the sheet | P0 | e2e | § 3 |
| TPL-401 | Given a drag from the panel dropped outside the sheet, or Esc during it, then nothing is added and nothing is unsaved | P1 | e2e | § 3 |
| TPL-402 | Given a press on a panel item without moving, then it's added once as in step 1 (TPL-043) | P1 | ui | § 3 |
| TPL-403 | Given a dimmed item or 50 items, when a drag starts, then no ghost and nothing added | P1 | e2e | § 3 |
| TPL-404 | Given a drop near the sheet's corner, then the whole item is inside the sheet | P1 | unit | § 3 |
| TPL-410 | Given an item, when it's dragged, then it moves to the pointer's place in whole mm and reloads there after Save | P0 | e2e | S2 |
| TPL-411 | Given an item at 12.3, when it's pressed without moving or moved under 4 px, then it stays at 12.3 and nothing is unsaved | P1 | e2e | § 3 |
| TPL-412 | Given a drag past any edge, then the item stops at the edge | P1 | unit | § 3 |
| TPL-413 | Given Esc during a drag, then the item returns, with no undo step and nothing unsaved | P1 | e2e | § 3 |
| TPL-414 | Given a `pointercancel` during a drag, then the item returns | P2 | e2e | § 3 |
| TPL-420 | Given each of the eight handles, when dragged, then only its edges move and the opposite edges stay | P0 | unit+e2e | S1 |
| TPL-421 | Given a box with both sides below 36 screen px at the current zoom, then corners only; zooming in shows all eight | P1 | e2e | S1 |
| TPL-422 | Given a handle dragged below the minimums (each kind, the prescription text's 20 mm included) or past the sheet, then the size stops there | P1 | unit | S1 |
| TPL-423 | Given a handle at 50% and at 200%, then it's the same size on screen and at least 8 px | P2 | e2e | S1 |
| TPL-424 | Given the Arabic and the English UI, then each handle is in the same physical place and moves the same edge | P1 | e2e | S1 |
| TPL-430 | Given a position at 12.34 after a drag at any zoom, then it never stores more than one decimal, in tenths | P1 | unit | S2 |
| TPL-431 | Given another item's left edge within 1 mm while moving, then it sticks and a line shows; past 1 mm it snaps to whole mm and the line goes | P0 | unit+e2e | S2 |
| TPL-432 | Given each pair of edge and center lines, on both axes, and the sheet's center, then each one sticks | P1 | unit | S2 |
| TPL-433 | Given guides while resizing, then only the moving edges stick | P1 | unit | S2 |
| TPL-434 | Given Alt held during a drag, then no guide and no whole-mm snap, with one decimal stored | P1 | e2e | S2 |
| TPL-435 | Given only one item on the sheet, then its sheet guides work and nothing fails | P2 | unit | S2 |
| TPL-440 | Given a selected item, when arrows, Shift + arrows or Alt + arrows are pressed, then it moves 1, 5 or 0.1 mm from its current value, in tenths | P0 | ui | S4 |
| TPL-441 | Given the Arabic UI, then the left arrow moves left | P1 | e2e | S4 |
| TPL-442 | Given the sheet's edge, then arrows stop there | P1 | unit | S4 |
| TPL-443 | Given Delete on a manual input, then it goes and the focus is in the sheet's area; on the prescription text, nothing happens | P1 | ui | S4 |
| TPL-444 | Given Esc on a selected item, then it's deselected and the focus stays | P2 | ui | S4 |
| TPL-445 | Given the focus in a number or text field, then arrows, Delete, Esc and the shortcuts keep their normal behaviour | P0 | ui | S4 |
| TPL-450 | Given an add, remove, drag, resize, committed field, page-size change, or calibration change, when undone and redone, then the layout is exactly as before, one step each | P0 | unit | S3 |
| TPL-451 | Given several nudges in a row, then one undo step; after 1 second or another action, a new one | P1 | unit | S3 |
| TPL-452 | Given 51 changes, then 50 can be undone and the buttons turn off at the end | P2 | unit | S3 |
| TPL-453 | Given an undo and then a new change, then redo is empty | P1 | unit | S3 |
| TPL-454 | Given Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z, then they work with the focus on the sheet; in a field the field's own undo runs, and the buttons still undo the layout | P1 | e2e | S3 |
| TPL-455 | Given changes undone back to the saved layout, then Save turns off and leaving asks nothing; a redo brings both back | P0 | ui | S3, D16 |
| TPL-456 | Given a save and then an undo, then Save is on: the saved layout is the new reference | P1 | ui | S3 |
| TPL-457 | Given a removed item brought back by undo, then its id, name and place are the same, and it's selected | P1 | unit | S3 |
| TPL-458 | Given selecting or zooming, then no undo step | P1 | ui | S3 |
| TPL-459 | Given the template removed, then the history is empty | P2 | ui | S3 |
| TPL-460 | Given A5 and A4, then Fit shows the whole sheet on opening, at 1280 × 720 too (below 50% when needed, not below 25%) | P1 | e2e | S5 |
| TPL-461 | Given minus and plus, then 25% steps from 50% to 200%, turning off at the limits | P1 | ui | S5 |
| TPL-462 | Given a drag at 50%, 100% and 200%, then the item lands under the pointer, with the same mm for the same sheet point | P0 | e2e | S5 |
| TPL-463 | Given any zoom, then the settings panel's mm are unchanged and the saved layout holds no zoom | P1 | ui | S5 |
| TPL-464 | Given a page-size change, then the sheet re-fits; given a window resize, then the zoom stays | P2 | e2e | S5 |
| TPL-465 | Given a template saved while viewing at 200%, when printed, then the sheet is true size | P1 | e2e | S5 |
| TPL-470 | Given a drag near the area's edge on a large custom sheet, then the area scrolls and the item follows | P1 | e2e | § 3 |
| TPL-471 | Given a drag from the panel across a scrolled sheet, then the drop position counts the scroll | P1 | e2e | § 3 |
| TPL-480 | Given the toolbar's buttons, then each has an accessible name and tooltip in both languages, and axe and the cut-text check pass | P1 | e2e | test rules |
| TPL-481 | Given a whole template built with the keyboard alone, then it saves | P1 | e2e | a11y |
| TPL-482 | Given below 900 px, then still the desktop-only message, with no sheet, box or handle in the page | P2 | ui | D12 |

## Designer: edge cases of step 3

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-500 | Given A4 at Fit, when a manual input is dragged from the panel, dragged until a guide shows it level with the date, resized by its left edge, nudged by Alt + arrow, then Ctrl+Z twice, Ctrl+Y once and Save, then after a reload each item is at the expected mm and the left-edge handle existed at that zoom (40 × 8 mm at 50% is 75.6 × 15.1 px) | P0 | e2e | § 1 Done when, C2 |
| TPL-501 | Given a drag from the panel dropped on the sheet, then exactly one item exists at whole mm, one undo removes it, and the `click` following the release doesn't add a second at the cascade place (`TemplateSidePanel.tsx:26-28`) | P0 | e2e | § 3, code |
| TPL-502 | Given a panel drag past 4 px, when it returns to the same entry and is released, or Esc is pressed and the button released over the entry, then nothing is added, nothing is unsaved, no ghost remains | P1 | e2e | § 3, code |
| TPL-503 | Given a press on an entry, when moved 3 px and released, then one item at the cascade place, no ghost; moved 4 px, the same; moved 5 px, a ghost shows. The same three distances on a box: unchanged, unchanged, moved. Diagonal (3, 3) = 4.24 px counts as past | P1 | e2e | § 3 U5 |
| TPL-504 | Given a right or middle press on an entry, a box or a handle, when moved past 4 px and released, then no ghost, no move, no resize, nothing added | P1 | e2e | gap |
| TPL-505 | Given 200% with the sheet wider than its area, when a panel drag is dropped over the settings panel, where the sheet's scrolled part lies hidden behind it, then nothing is added (the sheet's rectangle alone would say "on the sheet") | P1 | e2e | § 3 |
| TPL-506 | Given a panel drag, when dropped 1 px outside the sheet inside the area's padding, then nothing is added; 1 px inside the right edge, then added and moved in, fully on the sheet | P2 | e2e | § 3 |
| TPL-507 | Given a drop from the panel, then the new box has the focus and an arrow nudges it at once | P1 | e2e | gap, S4 |
| TPL-508 | Given 49 items, when one is added, then the info alert shows and the entries are disabled; undo: 49, entries enabled, a drag works again; redo: 50, disabled again | P1 | ui | § 3, `TemplateSidePanel.tsx:24,53` |
| TPL-509 | Given Alt held during a panel drag, then the drop isn't snapped and holds one decimal; guides don't stick | P2 | e2e | S2 |
| TPL-510 | Given an item drag, when the pointer leaves the window (another monitor) and is released there, then the item is at the clamped edge, one undo step, no drag left running. Real second monitor: manual; CI moves to coordinates outside the viewport (not verified that Playwright delivers them) | P1 | e2e | gap, § 3 U8 |
| TPL-511 | Given a panel drag released outside the window, then nothing is added and the ghost goes | P1 | e2e | § 3 |
| TPL-512 | Given a drag whose release was missed (Alt+Tab, released in another app), when the pointer returns with no button down (`buttons === 0`), then the item goes back, no step, it doesn't stick to the pointer; `lostpointercapture` with no `pointerup` does the same | P1 | e2e | gap, § 3 |
| TPL-513 | Given a `pointercancel` during a resize, then the box is back exactly; during a panel drag, nothing added and no ghost | P2 | e2e | § 3 (TPL-414 covers moves) |
| TPL-514 | Given a drag in progress, when the designer unmounts (session lost, another tab's logout), then no ghost, no console error, `user-select` restored, no pointer listeners left | P2 | e2e | D16, `contract.md:389-392` |
| TPL-515 | Given a clean template and a selected, focused box, when Alt+ArrowLeft or Alt+ArrowRight is pressed, then `defaultPrevented`, the item moves 0.1 mm, the URL stays and no guard question shows. E2e asserts the URL with real history behind; it may pass vacuously if headless doesn't run browser accelerators, so the ui half asserting `defaultPrevented` is the proof | P0 | ui+e2e | S4 |
| TPL-516 | Given Alt+arrow with the focus in a field, on an unselected box, or with nothing selected, then it isn't handled (`defaultPrevented` false, nothing moves), so the browser's Back runs and D16 asks when dirty | P1 | ui | § 3 (fields), D16 |
| TPL-517 | Given an Alt drag or Alt nudge, then the Alt `keydown` and `keyup` are `defaultPrevented` while the box has the focus or a drag runs, and the next arrow still nudges. Whether this stops Windows Chrome's menu focus is a manual case: CI has no browser menu | P1 | ui | gap, § 3 U8 |
| TPL-518 | Given a drag, when Alt goes down mid-way, then the next move is unsnapped; when it goes up, the next move snaps again and guides return; a release while Alt is held stores the unsnapped value | P1 | e2e | S2 |
| TPL-519 | Given the focus on a box, when Ctrl+Z, Ctrl+Y or Ctrl+Shift+Z is pressed on an Arabic keyboard layout (`key` «ئ» or «غ», `code` KeyZ or KeyY) or with Caps Lock (`key` "Z"), then undo or redo runs and `defaultPrevented` | P1 | ui | S3, Arabic |
| TPL-520 | Given steps in history, when a shortcut is pressed with the focus on a panel entry, the area, a toolbar button, the page-size combobox or `body` (a focused box just left), then it runs; in any `input`, `textarea` or contenteditable it doesn't | P1 | ui | S3, step3.md:61 |
| TPL-521 | Given the delete question, the D16 question or the page-size menu open, when a shortcut is pressed, then the layout behind doesn't change | P1 | ui | gap |
| TPL-522 | Given a drag on a clean template, when the page is reloaded, then no leave prompt and no half-done position is saved. Given the box focused, Ctrl+A changes nothing in the layout | P2 | e2e | D16 |
| TPL-523 | Given a drag or resize of a selected item, when Delete is pressed, then it's ignored: the item stays, the drag continues | P1 | e2e | gap |
| TPL-524 | Given a resize, when Esc is pressed, then x, y, w and h are exactly as before, no step, nothing unsaved, guides gone | P1 | e2e | § 3 (TPL-413 covers moves) |
| TPL-525 | Given a drag, when Ctrl+Z or Ctrl+Y is pressed, then history is unchanged, the drag continues, and a later Esc returns to the press position | P1 | e2e | gap |
| TPL-526 | Given a drag, when an arrow is pressed, then the item doesn't jump and the area doesn't scroll | P2 | e2e | gap |
| TPL-527 | Given a selected item in a drag, when Esc is pressed, then the drag ends and the selection stays; a second Esc deselects. With the button still held, moving doesn't restart the drag, and the release changes nothing | P1 | e2e | § 3 |
| TPL-528 | Given a drag, when Tab then Enter reach Save, undo or the page-size field, then no request holds a mid-drag position and the page size doesn't change: Tab is swallowed during a drag | P2 | e2e | gap |
| TPL-529 | Given a Save in flight (delayed route), when a drag ends before the answer, then the item stays, Save is on and leaving asks: the baseline is what was sent (`TemplateDesigner.tsx:180-184`) | P2 | e2e | TPL-242 |
| TPL-530 | Given a clean template in a drag, before the release, then Save stays off and after Esc nothing was ever unsaved | P2 | e2e | § 3, TPL-413 |
| TPL-531 | Given a drag, when the wheel scrolls the area and the button is released with no pointer move, then the item lands under the pointer, counting the new scroll | P1 | e2e | § 3 |
| TPL-532 | Given a drag, when the browser's Back runs (`page.goBack`, a mouse's back button), then the drag ends with the item back, and the guard answers on the layout before the drag: clean leaves, dirty asks; staying leaves nothing stuck to the pointer | P2 | e2e | D16 |
| TPL-533 | Given x = 12.3 and a +10 px move, when computed at each zoom, then with Alt and with snap (table): 50%: 17.6, 18; 75%: 15.8, 16; 100%: 14.9, 15; 125%: 14.4, 14; 150%: 14.1, 14; 175%: 13.8, 14; 200%: 13.6, 14. Also the same at Fit's non-step zoom (61.5%), one decimal only | P1 | unit | S2, S5, design § 3 |
| TPL-534 | Given x = 12.3, w = 40, when the left edge is dragged to 11.2, then x = 11, w = 41.3, and the right edge stays 52.3 in tenths; the right edge snaps likewise; a corner on both axes | P1 | unit | step3.md:40 |
| TPL-535 | Given w = 40.3, when moved, then w is exactly 40.3 throughout and after the drop | P1 | unit | step3.md:40 |
| TPL-536 | Given w = 40.3 on A5, when dragged past the right edge, then x = 107.7 (flush: the edge beats whole mm; 108 would be off the sheet, 107 leaves a gap). Given right edge 52.3, when the left handle crosses it, then x = 47.3, w = 5, no flip | P1 | unit | step3.md:33,37,40 |
| TPL-537 | Given a neighbour's left at 12.3, then a moving left edge at 13.3 sticks (exactly 1.0 mm), at 13.4 doesn't and snaps to 13. With two lines in range, the nearest wins; a tie is stable | P1 | unit | step3.md:42, § 3 U4 |
| TPL-538 | Given a neighbour's line within 1 mm, when an arrow moves the item, then it moves exactly 1 mm from the current value, with no stick and no line | P1 | ui | step3.md:43 |
| TPL-539 | Given w = 5.1 and a center line at 74, then x rounds by `roundTenth` (71.45 → 71.5) and stores one decimal. Given a custom sheet 150.5 wide, its center 75.25 compares in tenths without failing | P1 | unit | design § 3 Numbers |
| TPL-540 | Given 100 presses of Alt + arrow from 12.3, then 22.3 exactly in the layout and in the request. From 107.5 with a max of 107.7, one arrow lands on 107.7. Already at the edge: no change, no step, nothing unsaved | P1 | unit | S4, step3.md:57 |
| TPL-541 | Given a drag done in 50 small moves and the same drag in one, then the same mm: positions come from the press, not from adding up rounded moves | P1 | e2e | S2 |
| TPL-542 | Given a drag past 4 px that returns and ends on the same layout (a whole-mm item), then no step and nothing unsaved. Given x = 12.3, the same gesture lands on 12 and is one step | P1 | e2e | § 3 |
| TPL-543 | Given Windows display scaling (`deviceScaleFactor` 1.25 and 1.5) and browser zoom, when dragged, then the item lands under the pointer with the same mm | P2 | e2e | S5 |
| TPL-544 | Given an item partly past the sheet (from a hand-made layout via MSW, or X = 140 typed, applied uncorrected per `contract.md:600`), when pressed without moving, then it's unchanged and Save still refuses; when dragged, it comes inside on the first move; when an arrow is pressed, it lands at the nearest inside position; undo restores the off-sheet value | P1 | unit+ui | § 3, TPL-224 |
| TPL-545 | Given a typed width of 1, 0 or −5, then the handles don't compute a broken box; a handle drag gives at least the minimum | P2 | unit | § 3, `contract.md:600` |
| TPL-546 | Given two overlapping items, when the overlap is pressed, then the later in item order (the one on top) is selected and moves; order doesn't change, and Save sends the same order (`layout.ts:369`) | P1 | e2e | design § 3, gap |
| TPL-547 | Given an item flush with each sheet edge and corner, then every handle shows its full 8 px target and can be dragged, inward included; given a selected item under another, its handles stay above the covering box (`TemplateSheet.tsx:64` clips the sheet) | P1 | e2e | step3.md:37, C3 |
| TPL-548 | Given items, then only the selected one shows handles; none after Esc or Delete; handles aren't inside the button (axe `nested-interactive`), and neither they nor guide lines appear in print | P1 | e2e | § 3, `TemplateSheet.tsx:74` |
| TPL-549 | Given a fully covered item, when reached by Tab and Enter, then it's selected, arrows move it and its handles work: the only way to it without moving the cover | P1 | e2e | gap |
| TPL-550 | Given 5 × 4 mm and 40 × 4 mm boxes at 50% (18.9 × 7.6 and 75.6 × 7.6 px, thinner than an 8 px handle), then a part of the box still starts a move, and the handles' order of priority is stable | P1 | e2e | step3.md:37 |
| TPL-551 | Size rule table (mm, zoom → handles): 5 × 4, 100% → 4; 9 × 9, 100% (34 px) → 4; 10 × 10, 100% (37.8 px) → 8; 40 × 8, 50% (75.6 × 15.1 px) → 8 | P1 | unit | S1, C2 |
| TPL-552 | Given a selected box, when Shift, Ctrl or Alt + arrows are pressed, then w and h never change; typing in the width and height fields does change them | P1 | ui | step3.md:57 |
| TPL-553 | Given a long text overflowing its box (`TemplateSheet.tsx:104-116`), when the overflow is pressed, then that item is selected and moved, even over a neighbour | P2 | e2e | TPL-239 |
| TPL-554 | Given 50 items on A4, when one is dragged, guides stick, then undo, redo and Save work, and the panel stays disabled | P2 | e2e | design § 3 limits |
| TPL-555 | Given A selected, when B, unselected, is dragged, then B is selected with handles and A's handles go. Esc during it: B back, selection stays B, since selecting is no step and `TemplateSheet.tsx:80` selects on click | P1 | e2e | step3.md:33 |
| TPL-556 | Given A selected and the focus tabbed to unselected B, when an arrow is pressed, then nothing moves and it isn't `defaultPrevented` (the area may scroll); Enter selects B. Given a selected, focused box, arrows are `defaultPrevented` also at the sheet's edge | P1 | ui | step3.md:47 |
| TPL-557 | Focus table: Esc → the box; Delete → the area; settings' Remove → the area; undo removing the focused box → the area; panel click → the entry (contract); the last undo by a focused toolbar button, which turns off → not lost to `body` | P1 | ui | step3.md:54-55, `contract.md:285` |
| TPL-558 | Given nudges, when another item is selected, Save runs, or an undo runs within the second, then the next nudge is a new step. Right then left within a run, net zero: no step left | P1 | unit | step3.md:59 |
| TPL-559 | Given a press or drag on a box or handle, then the box has the focus afterwards, so arrows work with no extra click (a `preventDefault` on `mousedown` would break this) | P1 | e2e | step3.md:47 |
| TPL-560 | Given Delete held (key repeat), then one item goes; a repeat on the area does nothing. Backspace removes nothing | P2 | ui | step3.md:54 |
| TPL-561 | Given 200%, when arrows take a box past the visible area, then the area scrolls to keep it visible | P2 | e2e | gap |
| TPL-562 | Given a press or drag on an entry, box or handle, in both languages, then the page's selection stays collapsed, and text in a field can still be selected afterwards | P2 | e2e | gap |
| TPL-563 | Given fields, when tabbed through with no change, or typed and undone natively back to the start, or 12.34 typed on 12.3, then no undo step | P1 | ui | step3.md:59 |
| TPL-564 | Given a static text field, when Enter is pressed, then a new line and no step; on blur, one step (C6). A name field: blur or Enter, one step however many keys were typed | P1 | ui | step3.md:59, `contract.md:329` |
| TPL-565 | Given "abc" in A's X (a raw input), when undo removes A or restores X, then the raw input goes, Save isn't left blocked with no visible message, and the dirty state follows (`TemplateDesigner.tsx:102,166`; `removeSelected` already purges at :136) | P1 | ui | code |
| TPL-566 | Given a layout saved at B after A, when undone to A, then Save on and leaving asks; when redone to B, then Save off, leaving asks nothing, `beforeunload` gone. Given Save at A after that undo, redo to B: Save on, history kept | P1 | ui | S3, D16 |
| TPL-567 | Given changes undone to the saved layout, then each exit kind asks nothing: a tab (blocker), Back, logout (`confirmLeave()`), and no `beforeunload` listener; a raw input elsewhere keeps Save on and the question | P1 | ui | D16, `useUnsavedGuard.ts:32-61` |
| TPL-568 | Given history and a changed zoom, when leaving (D16 confirmed) and returning, or reloading, then undo and redo are off and the zoom is at Fit. The D16 question cancelled: history, selection and zoom unchanged | P1 | e2e | step3.md:62, S5 |
| TPL-569 | Given a new sheet (`baseline` null), when an item is added and undone, then Save stays on and leaving asks (C7); after the first save, an undo: Save on | P1 | ui | `contract.md:341` |
| TPL-570 | Given history, when the query refetches and answers another layout (an invalidation, another tab's save), then draft, baseline, selection and history don't change, and undo uses the local steps | P1 | ui | `contract.md:339` |
| TPL-571 | Given clinic A with history, when going to clinic B (`ClinicPage.tsx:87`), then B's undo is off and Ctrl+Z changes nothing. The same for leaving to the Staff tab and back | P1 | ui | TPL-245 |
| TPL-572 | Given a failed Save with `items[2].name` named, when undone so the indexes shift, then the message doesn't land on another item (`TemplateDesigner.tsx:221`): an undo clears server messages, like an edit (:110) | P2 | ui | code |
| TPL-573 | Given the delete cancelled or failed, then history stays. Given success then «إنشاء قالب», both buttons are off | P2 | ui | step3.md:62 |
| TPL-574 | Given history and the window narrowed below 900 px, then shortcuts and Delete change nothing behind the message; widened, history and selection are as before (TPL-229) | P2 | ui | D12 |
| TPL-575 | Given a language change, then history stays, undo works, the sheet doesn't mirror (TPL-234) | P2 | ui | S3 |
| TPL-576 | Given a removed item brought back, then it's at its old index (paint order) and, with nothing else changed, Save is off (`layout.ts:369` is order-sensitive) | P1 | unit | S3, D16 |
| TPL-577 | Selection table: undo of an add → cleared; redo of an add → the item; undo of a remove → the item; redo of a remove → cleared; undo of a change to A with B selected → A; undo or redo of a page size → the selection kept if it exists; undo or redo of a calibration change → the selection unchanged | P1 | unit | step3.md:63, step 4 § 5 |
| TPL-578 | Given more than 50 changes since the load, when all 50 are undone, then the saved layout is out of reach: Save stays on and leaving asks | P2 | unit | step3.md:62 |
| TPL-579 | Given a page-size change that moved and shrank items, when undone, then each is exact (unlike going back by the select, TPL-223) and the sheet re-fits. The same size committed or an invalid measure: no step, no re-fit | P1 | ui | step3.md:59,67 |
| TPL-581 | Given typed text in a focused field, when the toolbar's Undo is clicked, then blur commits first, the undo reverts that commit, and the field shows the layout's value, not the typed text (`MmField.tsx:38`) | P1 | ui | step3.md:61 |
| TPL-582 | Given X focused with typed text, when the box is dragged, then the field shows the new X afterwards | P1 | e2e | `MmField.tsx:38` |
| TPL-583 | Given a Save in flight, when undo runs, then the answer sets the baseline to what was sent, the layout stays undone, and Save is on | P2 | ui | TPL-242 |
| TPL-580 | Given 420 × 600 mm at Fit, then Fit is below 50%, minus off, plus goes to 50%, the area scrolls both ways when the sheet is larger than the area, and at 200% on A4 all four corners are reachable by scroll in both languages (a centered `transform-origin` would put the left part beyond scroll's reach) | P1 | e2e | step3.md:67 |
| TPL-584 | Given 50%, then the area has no leftover scroll from the unscaled size (the wrapper at `TemplateDesigner.tsx:259` is `fit-content`, and a transform doesn't change layout size) | P1 | e2e | C1 |
| TPL-585 | Given a drag with the pointer held still in the 24 px band, then the area keeps scrolling, the item follows with no pointer move, and it stops at the end. Esc: the item is back, the scroll stays | P1 | e2e | step3.md:70 |
| TPL-586 | Given the Arabic UI at 200%, then the area is still `dir="ltr"` (`TemplateDesigner.tsx:249`, `contract.md:286`), `scrollLeft` ≥ 0, auto-scroll right raises it, and the same sheet point gives the same mm as in English | P1 | e2e | RTL |
| TPL-587 | Given Fit at a non-step value (A5 at 1280 × 720: ≈ 61% if height is the limit), when plus or minus is pressed, then the next multiple of 25 (75, 50); the percentage shows a whole number | P1 | e2e | C4 |
| TPL-588 | Given each way the sheet first appears (load, «إنشاء قالب» from the empty state, widening from below 900 px), then Fit is computed then, from a measured area, not 0 | P1 | e2e | step3.md:67 |
| TPL-589 | Given a panel drag entering the 24 px band from the panel's side (the left in English, the right in Arabic) on a scrollable sheet, then the drop counts the scroll at the drop | P2 | e2e | step3.md:70 |
| TPL-590 | Given 1280 × 720 and the page not scrolled, when a drag reaches the area's bottom, then the band can be reached in the window and it scrolls (not measured: `maxHeight` assumes 200 px above the area, and the zoom toolbar adds height) | P2 | e2e | `TemplateDesigner.tsx:252` |
| TPL-591 | Given A4 at Fit on a 1280 × 720 window (about 33%) and a sheet at 25%, with nothing selected, then every box's outline stays visible all round: about 1 px on screen at 25%, 33%, 50%, 100% and 200%, whatever the box's pixel position; selected, about 2 px. The outline is inset: the box's measured size stays exact | P1 | e2e | acceptance #1 |
| TPL-592 | Given a window tall enough for everything (1920 wide and 970 high, or what the settings need if more, at most 1200 high; nothing selected), then the page has no vertical scrollbar and the area's bottom is inside the window; at 1280 × 720 too the area's bottom is inside the window with the page not scrolled | P2 | e2e | acceptance #8 |
| TPL-593 | Given a panel drag at 50% and at 200%, then the ghost's text is the item's font × the zoom (11 pt × zoom / 100), and its font and wrapping match the item: for the longest entry («التاريخ والوقت بصيغة ISO», "ISO date and time") the computed `font-family` starts with the print font's family, `line-height` over `font-size` is 1.4 within 0.01, and the text is wrapped, not cut or running out sideways (`scrollWidth` ≤ `clientWidth`) | P2 | e2e | acceptance #11, acceptance round 2 |
| TPL-594 | Given a move or a resize with the pointer past the area's edge, then the area keeps scrolling on that axis and the item follows; given a panel drag with the pointer over the side panel on a scrolled sheet, then the area doesn't scroll | P1 | unit+e2e | User, T5 (acceptance #3) |
| TPL-595 | Given a selected item out of view after a zoom press, Fit, undo or redo, then the area scrolls so its box shows; with nothing selected the scroll stays | P1 | ui+e2e | User, T5 (acceptance #2) |
| TPL-596 | Given the focus on Save, when a save makes it turn off, then the focus is in the sheet's area, not on `body`; a Save refused by the rules keeps it on and the focus stays | P2 | ui | User, T5 (acceptance #9) |

## Step 4: printer correction

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-600 | Given a saved template with X = 2, Y = −1.5, when a staff member prints in Arabic and in English, then every item in the PDF sits 2 mm right and 1.5 mm up of its designed place, within 0.1 mm, the same in both languages | P0 | e2e | A4, § 3 |
| TPL-601 | Given that template, then the designer's item numbers and boxes are unchanged | P0 | e2e | A4 |
| TPL-602 | Given calibration, then the PDF's page size and the page count of a 40-drug prescription equal those with 0, 0 | P0 | e2e | § 3 |
| TPL-605 | Given a raw row saved before this step (no `calibration`), when read by either route, then 0, 0 is answered; the designer and a print show no `NaNmm` | P0 | api+ui | § 4 |
| TPL-606 | Given a PUT with no `calibration` or `null`, then it saves as 0, 0 (an older tab's Save resets it: accepted) | P1 | api | § 4 |
| TPL-607 | Given −20, 20, −20.04 and 20.04, then they save (the last two as ∓20.0); −20.05 and 20.05 answer `templateCalibrationInvalid` naming the field | P0 | unit | A5 |
| TPL-608 | Given 2.345, then 2.3 is stored; given −0.04, then 0 | P1 | unit | § 4 |
| TPL-609 | Given `calibration` with a null or missing number, then `invalidRequest` names it; a string that isn't a number, `5`, `[]`, `{}` or 1e30 answers `invalidRequest`; an extra property is dropped | P1 | api | § 4 |
| TPL-610 | Given the shared fixture's rows, then server and client agree on every calibration case | P0 | unit | § 4 |
| TPL-612 | Given an old template opened, then Save is off and leaving asks nothing | P0 | ui | § 5 |
| TPL-613 | Given X changed, then Save turns on, leaving asks, undo restores the value, and Save off again; saved and reloaded, the field shows it | P0 | ui | P5, § 9 |
| TPL-614 | Given X typed with Arabic digits, a comma or a leading minus, then it's read; `abc` shows `numberRequired` and Save refuses | P1 | ui | § 3 |
| TPL-615 | Given X = 21, then the message shows at once, Save and Test print refuse | P0 | ui | A5 |
| TPL-616 | Given the fields in Arabic, then they're `dir="ltr"` | P1 | ui | § 3 |
| TPL-617 | Given a box 1 mm from the right edge and X = 2, then the cut warning shows; X = 1 exactly: no warning; X = 0: none; the same on all four sides, in whole tenths (a sum like 210.1 doesn't misfire) | P0 | unit | A6 |
| TPL-618 | Given the warning, when Save and when printing, then both still work | P0 | ui | A6 |
| TPL-620 | Given a box pushed off the paper, when printed, then the sheet still clips (`overflow`) and the PDF has no extra page | P1 | e2e | § 3 |
| TPL-621 | Given the template deleted and created again, then calibration is 0, 0 and the picture shows | P1 | e2e | P1 |

## Step 4: test print

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-630 | Given Test print on an unsaved draft, then the print holds the draft's values, no API request is sent, Save stays on | P0 | e2e | A7 |
| TPL-631 | Given Test print with nothing unsaved, then Save stays off | P1 | ui | A7 |
| TPL-632 | Given a rule error or raw text, when Test print, then the messages show, the first problem is selected, nothing prints | P0 | ui | § 3 |
| TPL-633 | Given a sheet width being typed, when Test print, then it commits first and prints the new size | P1 | ui | § 3 |
| TPL-634 | Given a double click, then one print | P1 | ui | § 5 |
| TPL-635 | Given calibration, then the test page's boxes shift by X and Y, the top ruler's ticks by X and the left's by Y, in the PDF, also when designed at 200% zoom | P0 | e2e | A9, P4 |
| TPL-636 | Given a picture shown, then the print root holds no `img` and the test PDF has no image operations (`getOperatorList`) | P0 | e2e | A9 |
| TPL-637 | Given 50 boxes and a 20 mm prescription box at 36 pt, or Y moving a box past the sheet's bottom, then the test PDF is exactly one page | P0 | e2e | A7 |
| TPL-638 | Given each kind, then the sample is its name, the real value now, `2/3` for the page number, the text as typed, and the fixed lines | P1 | unit | P3 |
| TPL-639 | Given the test page with `printBackground: false`, then frames and ruler lines are drawn: a computed border and path operations in the PDF, without asserting exactly 0.2 mm | P0 | e2e | § 3 |
| TPL-640 | Given the rulers on A4 and a custom 50 × 50, then ticks run to the sheet's end, numbered every 10 from the corner, in Latin digits in Arabic too | P1 | ui | P4 |
| TPL-641 | Given Test print, then the tooltip shows the 100% hint, in both languages | P2 | ui | A9 |
| TPL-643 | Given Test print with nothing being typed and no errors, then after it no undo step and no toast exist, and the zoom and selection are unchanged | P1 | ui | A7, § 3 |
| TPL-644 | Given `TemplateDesigner` with no paper adapter, then no picture section and no request for it | P1 | ui | § 5 |

## Step 4: the paper image

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-650 | Given a PNG, when picked and Upload is pressed, then it shows behind the boxes, filling the sheet, at 50%, with no Save; its name shows; the `img` has empty `alt` and `aria-hidden` | P0 | e2e | A10 |
| TPL-651 | Given a JPEG, then it's accepted and listed, and the section shows it | P1 | api+ui | A10 |
| TPL-652 | Given a PDF, a WebP or a PNG named `.jpg`, then refused; on screen the translated message shows and the old picture stays | P0 | api+ui | A10 |
| TPL-653 | Given a file at the limit, then accepted; one byte over, `attachmentTooLarge` | P1 | api | A10 |
| TPL-654 | Given a POST while a picture exists, or a PUT on its id, then it replaces: one row listed, the old row marked deleted, its file still on disk | P0 | api | A12 |
| TPL-655 | Given Remove and its confirm, then the picture is gone at once, the row is marked and the file stays; a second delete is 404; Cancel keeps it | P0 | api+ui | A12 |
| TPL-656 | Given unsaved layout changes, when uploading or removing, then the layout's changes stay, Save stays on, undo doesn't touch the picture | P0 | ui | A12 |
| TPL-657 | Given only a picture change, then Save stays off and leaving asks nothing | P0 | ui | A12 |
| TPL-658 | Given the switch off, then the picture is hidden with no new request; on again, it shows | P1 | ui | A11 |
| TPL-659 | Given opacity changed and the page reopened, then 50% and shown | P1 | ui | A11 |
| TPL-660 | Given the slider, then keyboard arrows step 10 within 10–100 and it has a name; RTL doesn't reverse the meaning of more | P2 | ui | A11 |
| TPL-661 | Given a press where the picture shows, then the sheet's press rules hold: an item below it still takes the press, the picture can't be dragged | P0 | e2e | § 3 |
| TPL-662 | Given the page size changed, or a picture of other proportions, then it stretches to fill the sheet exactly | P1 | e2e | A10 |
| TPL-664 | Given zoom at 25%, 100%, 200%, then the picture matches the sheet exactly | P1 | e2e | A10 |
| TPL-665 | Given a failed read or an `img` `error` event, then the message and Retry show (with the toast of TPL-727), the sheet works, printing is unaffected, and Retry shows it after recovery | P0 | ui | A14 |
| TPL-666 | Given a real print with a picture, then the PDF has no image operations, and a staff member's page makes no `paper-image` request ever | P0 | e2e | A13 |
| TPL-667 | Given clinic A's picture ID on clinic B's route, for read, delete and content, then 404 | P0 | api | A13 |
| TPL-668 | Given a staff token, a clinic owner's token and no token, then 403, 403 and 401 on all six routes | P0 | api | A13 |
| TPL-669 | Given a missing, deleted or template clinic, then 404 on all six routes; a suspended clinic is managed | P1 | api | A13 |
| TPL-670 | Given a clinic with no picture, then the list is empty and the section shows the rules, with no "No files yet" line | P1 | ui | § 3 |
| TPL-671 | Given a draft with no saved template, then upload works and the picture stays after the draft is abandoned | P1 | e2e | § 3 |
| TPL-672 | Given the template deleted, then the picture's row stays; the empty state shows no picture section | P1 | api+ui | P1 |
| TPL-673 | Given a new clinic from the template clinic, then it has no picture | P2 | api | attachments § 6 |
| TPL-674 | Given clinic A's picture open, when switching to clinic B, then A's picture never shows, its URL is revoked, as on replace and removal, and an upload in flight aborts | P0 | ui | § 3 |
| TPL-675 | Given a picture removed in another window, then Remove here gets a 404 that reloads the list and says so; Upload here fails the same way with Retry on the file, and Retry adds a new picture | P1 | ui | § 4 |
| TPL-676 | Given two live rows from a race, then the API answers newest first and the screen shows the newest; removing it brings the older back | P2 | api+ui | § 4 |
| TPL-677 | Given below 900 px, then `desktopOnly` shows and an upload in flight aborts; widening keeps the draft and shows the picture again at 50% | P1 | ui | § 3 |

## Step 4: the shared column, names and languages

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-680 | Given 900–1199 px, then panel and settings share a column beside the sheet, each reachable by scroll, and numbers and sheet are visible together | P1 | e2e | § 6 |
| TPL-681 | Given 1200 px and up, then three columns as today | P1 | e2e | § 6 |
| TPL-682 | Given Fit at 1000 px, then it's computed from the new layout and pressing it twice gives the same zoom | P1 | e2e | § 6 |
| TPL-683 | Given two items with one name, when Save, then both show `templateItemNameTaken`, and fixing either clears both | P1 | ui | § 6 |
| TPL-686 | Given Arabic, then all new labels, messages and hints show translated, with no cut text and no axe failure on the designer | P0 | e2e | § 9 |
| TPL-687 | Given real paper and a real printer, when a test print is measured and corrected, then the second print lines up within 1 mm | P0 | manual | § 1 |
| TPL-688 | Given a real browser with "Background graphics" off, then outlines and rulers print | P1 | manual | § 3 |

## Step 4: edge cases of the T0 reviews

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-700 | Given `+2` or `−2` (U+2212), then read as numbers | P0 | unit+ui | § 3 |
| TPL-701 | Given 1280 × 800, when Save refuses an item, then the item's section is open and its message is in view; the correction's X and Y are reachable by opening their section; narrowing below 900 px and widening afterwards scrolls nothing | P1 | ui+e2e | § 3, [contract](../../design/prescription-templates.step4.contract.md) § 4.3.1 |
| TPL-702 | Given A selected, when X is typed over several keys, then one step; undo and redo keep A, no re-fit | P1 | unit+ui | § 5 |
| TPL-703 | Given X open, when a box is dragged, an item field typed, or Undo clicked, then a `calibration` step, not `item`; `abc` is cleared by undo | P1 | ui | § 3, P5 |
| TPL-704 | Given both languages, then the helper line, range, cut warning and load failure read exactly as § 9 | P1 | ui | § 9 |
| TPL-705 | Given x 140, w 20 on A5 and X = −20, then still `templateItemOutsidePage`: calibration doesn't excuse a box | P1 | unit | § 3 |
| TPL-706 | Given only X invalid, then the message is on the field, not toasted, selection unchanged; a server `calibration.xMm` shows there too | P0 | ui | § 3, § 4 |
| TPL-707 | Given a test print, then the print root shows `2/3` and the manual input's name, not empty | P0 | e2e | P3 |
| TPL-708 | Given a second click, `detail` 2, after the first flow ended, then one print | P1 | ui | § 5 |
| TPL-709 | Given a job left (no `afterprint`), when pressed again after a size change, then one root, one `@page`, the new values; later edits don't alter the job; leaving removes it | P1 | ui | § 5 |
| TPL-710 | Given a picture and no job, under print media (Ctrl+P), then the picture isn't printed | P0 | e2e | A13 |
| TPL-711 | Given one template, then each value's position on the test page equals the real print's within 0.1 mm, and it wraps the same | P0 | e2e | § 3 |
| TPL-712 | Given Y ≤ −6 or X ≤ −6, then both rulers are still on the page | P1 | e2e | P4 |
| TPL-713 | Given 100% opacity, then the grid and box marks show above the picture | P0 | e2e | A10 |
| TPL-714 | Given 899, 900, 1199, 1200 px, then message, two-column, two-column, three-column | P1 | e2e | § 6 |
| TPL-715 | Given the shared column scrolled, in Arabic too, when a panel entry is dragged, then it lands under the pointer; a drop over settings adds nothing | P1 | e2e | § 6 |
| TPL-716 | Given the real routes, then `/rules` gives the config's limit and types; `GET /{id}` returns the bytes with `attachment` and `nosniff`; empty, bad-name, non-multipart and two-file uploads are refused | P1 | api | § 4 |
| TPL-717 | Given a landscape 210 × 148 and a custom 50 × 50 with calibration, then items shift and the page size is unchanged | P1 | e2e | § 3 |
| TPL-718 | Given a PNG signature with a corrupt body (passes the server), then `loadFailed` and Retry | P1 | e2e | A14 |
| TPL-719 | Given § 1's whole journey, with staff printing, then every "Done when" holds | P0 | e2e | § 1 |
| TPL-720 | Given a staff print at 375 px with calibration, then PDF items shift, with no horizontal scroll | P1 | e2e | § 8 |
| TPL-721 | Given 20.04 typed: no error; 20.05: error; −0.04: exactly 0 and clean against baseline 0 | P1 | unit | A5 |
| TPL-722 | Given three items sharing a name, then all are marked; fixing one keeps the other two; `validateLayout` still names only the later ones (rule 8e): `items[2]` of two, never the first | P1 | unit+ui | § 6 |
| TPL-723 | Given calibration saved elsewhere, then staff's next print uses it with no reload | P1 | ui | § 3 |
| TPL-724 | Given over 50 items and a bad calibration, then server and client give the same errors | P1 | unit | § 4 |
| TPL-725 | Given a picture stored, then its row has Preview, Download and Remove, no Replace icon and no "Download all"; a new pick shows beside it and replaces it only when Upload is pressed | P1 | ui | P6, P7, P8 |
| TPL-726 | Given the picture's opacity at 100% and hidden, a zoom of 75% and a picked file not uploaded, when a Test print's PDF is made, then the switch, opacity, zoom and picked file are as they were, and the picture isn't fetched again | P1 | e2e | [contract](../../design/prescription-templates.step4.contract.md) § 10.25 |
| TPL-727 | Given the picture's read fails or its `img` gives an `error` event, then `printTemplates.paper.loadFailed` toasts once per failure, beside the inline message and Retry, which stay (TPL-665); a Retry that fails again toasts again; a load that succeeds doesn't toast | P1 | ui | [contract](../../design/prescription-templates.step4.contract.md) § 10.26 |
| TPL-728 | Given `testPrintChunk`, then its Arabic lines have `dir="rtl"` and a line with no right-to-left letter comes out `dir="ltr"` with `text-align:right`, as `cleanPrintHtml` gives a real line | P2 | unit | [contract](../../design/prescription-templates.step4.contract.md) § 10.27 |

## Step 4: the settings' sections and an item's alignment

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| TPL-729 | Given the settings, then the sheet's section is open at first and at most one is open; pressing the open one closes it, leaving all closed | P1 | ui | [contract](../../design/prescription-templates.step4.contract.md) § 4.3.1 |
| TPL-730 | Given another section open, when a box is pressed, clicked, or entered, or an item is added, also when it was already selected, then the item's section opens; undo, redo, typing and a nudge leave the open section as it is | P0 | ui | [contract](../../design/prescription-templates.step4.contract.md) § 4.3.1 |
| TPL-731 | Given a picked file, a running upload or typed text, when its section closes, then they stay | P1 | ui | [contract](../../design/prescription-templates.step4.contract.md) § 4.3.1 |
| TPL-732 | Given a problem in a closed section, when Save or Test print refuses, then the first problem's section opens and its message is in view; another closed section with an error shows the mark, and fixing it clears the mark | P0 | ui | [contract](../../design/prescription-templates.step4.contract.md) § 4.3.1 |
| TPL-733 | Given the correction's section closed and a box pushed off by it, then the cut warning shows | P0 | ui | A6, [contract](../../design/prescription-templates.step4.contract.md) § 4.3.1 |
| TPL-734 | Given 1280 × 800 and an item selected, in both languages, then the sheet is in view with no page scroll; the settings scroll inside themselves, so every section header is reachable there, and all four show together when the sections are closed; the sheet stays in view while the opacity slider moves | P1 | e2e | [contract](../../design/prescription-templates.step4.contract.md) § 4.3.1 |
| TPL-735 | Given the paired number fields at 1000 and 1280 px, in both languages, then no cut text and no axe failure | P1 | e2e | [contract](../../design/prescription-templates.step4.contract.md) § 4.3.1 |
| TPL-736 | Given another section open, when reopened or widened from below 900 px, then the sheet's section is open | P2 | ui | [contract](../../design/prescription-templates.step4.contract.md) § 4.3.1 |
| TPL-737 | Given a short item, then right is on by default; a press on center or left applies at once on the sheet, is one undo step, turns Save on, and saved and reloaded it stays; an old template's items read right and it isn't dirty | P0 | ui | [contract](../../design/prescription-templates.step4.contract.md) § 4.3.2, § 10.29 |
| TPL-738 | Given `align` on each kind, then a short item keeps it and the prescription text drops it; another value, `Center` included, answers `templateLayoutInvalid` on `items[i].align`; server and client agree through the fixture | P1 | unit | [contract](../../design/prescription-templates.step4.contract.md) § 4.3.2 |
| TPL-739 | Given a PUT with `align`, then it's stored and answered; missing or null saves and reads as right; a bad value or a wrong type is refused by the route | P1 | api | [contract](../../design/prescription-templates.step4.contract.md) § 4.3.2 |
| TPL-740 | Given a static text, a manual input and an ISO value, each at right, center and left, then in the real print's PDF and Test print's, in Arabic and English, its run ends at the box's right edge, centers on it, or starts at its left, within 0.5 mm, the box itself unmoved | P0 | e2e | [contract](../../design/prescription-templates.step4.contract.md) § 4.3.2 |
| TPL-741 | Given both languages, then the buttons read left, center, right from the screen's left, each named, with a tooltip, and reachable by keyboard | P2 | ui | [contract](../../design/prescription-templates.step4.contract.md) § 4.3.2 |
| TPL-742 | Given the prescription text selected, then no alignment control shows | P1 | ui | [contract](../../design/prescription-templates.step4.contract.md) § 4.3.2 |
