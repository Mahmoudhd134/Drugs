# Pages: the frame and the five kinds

Sizes are [names](../../../../ClinicHub.Web/src/ui/theme/names.md). "Phone" is under 768 px, "tablet" 768 to 1099, "computer" 1100 and wider. The two screens to design for are 1366×768 and 390×844. A browser takes part of them: **what the page really gets is about 1366×650 and 390×700**, and every rule about what must be visible is measured there.

## The frame of every page

**L1. Computer: one bar at the top, no side menu.** It is one part, the same on every page; a page gives it only the current destination and the counts. From the start side: the clinic's letter or logo (`letter` high) and its name in `weight-strong` · the destinations in words · the patient search, `width-search` wide · then at the end side «مشكلة أو طلب» · the bell · the person's name · «اقفل أو بدّل». Height `bar-height`, `space-6` from both sides, `space-2` between neighbours, `space-6` between groups. All its words in `text-body`; destinations `weight-label`, the open one `weight-strong` on `bar-lift` with `radius-control`. The search field is `surface` with `ink` and its icon in `ink-soft`. When it gets tight the search shrinks to an icon first, then «مشكلة أو طلب» and «اقفل أو بدّل» (`flag`, `lock`, each with its words as tooltip and accessible name); the person's name stays, and the words of the destinations are never shortened. The bar stays while scrolling. *Why: a side menu takes the width that a panel beside the list needs; and a bar that differs a little between pages jumps.*

**L2. Phone and tablet: a bar at the top and one at the bottom, both always there.** Top: the letter and the clinic's name; at the end side search as an icon, then the bell. Bottom, `bottom-bar` high, in `bar` and `on-bar`: the person's first 4 destinations at most, each an icon above its word in `text-support`, the open one on `bar-lift` with `weight-strong`, and last «المزيد» with the `menu` icon (three lines). The icons, on every page: today's list `list`, patients `users`, clinic setup `settings-2`, the back button `arrow-right` (in English `arrow-left`). «المزيد» opens a menu above it with the other destinations, «مشكلة أو طلب», the account, «اقفل أو بدّل». The word «المزيد» is for this place alone: inside pages it is «خيارات أكثر» with «⋯». On a page or panel for one piece of work the main button takes the bottom bar's place. The bottom bar hides while the keyboard is open.

**L3. The frame is not yours to change.** A page adds no destination, no second bar and no second search. One search field on each page: the bar's own. Who may not see patients has none, except on today's list, where it looks through the lines.

**L4. Under the bar, on every page:** one row, at least `page-top` high. On a list: the title (`text-title`), at most one short line of facts, the day's back and forward, and at the end side the page's own button and «خيارات أكثر». On a page opened from another: the back button with the word of where it goes («الموظفون») and nothing else. On the phone the title and the page's own button stay («حجز جديد»: an act done several times a day is a visible button at every size), the day's date and buttons go below or into «خيارات أكثر»; words wrap rather than leave the screen. This row is also the place of the result line (P16). No banner, no welcome, no breadcrumb inside a clinic, no coloured area behind it.

**L4a. A list people are served from** has, under that row and in this order: one strip for everything that waits for work, each a short sentence with its count, gone when nothing waits; then for each doctor a session line: who, when, and the count of every group that needs something: «7 ينتظرون · 3 لم يصلوا». Then the lines, the one inside first and the next to go in clearly marked (P14). No tiles of numbers. **A group people act on often is never only reachable by scrolling:** while it is below the screen, a normal button stuck to the bottom of the list, always in the same place, names it with its count and jumps to it: «لم يصلوا · 3». The list ends above it between two lines, never through a name. Groups are kept apart by a gap wider than between lines, so that numbers out of order (4, 3, 2, 5, 1) read as groups and not as a mistake. With several doctors the same for a session below the screen, with who is inside and who is next: «د. هدى · عندها 2 · التالي 3».

**Strips** (this one, the return strip, session lines) are at least `row-strip` high and one row on the computer. On the phone the sentence wraps and the strip grows; its button is always whole, and the count of what is hidden always visible, with a noun and the total: «7 آخرون ينتظرون إجراءً», not «+2». Shorten the words first, then hide whole items into the count; never clip.

**L4b. The call** (the doctor asks for the next patient) appears on every page of whoever answers it, in `call`, above any panel. Content: «مطلوب الآن», the number in `text-name`, the name, the doctor, and two buttons: the line's own button of this moment («أدخل علي») and «لا رد». Computer: inside the bar with `space-1` free above and below, `radius-control`, at the end side in place of «مشكلة أو طلب», the bell and the person's name; the search shrinks to its icon to make room, unless someone is typing in it. The destinations and «اقفل أو بدّل» keep their places. Phone: it takes the top bar's place except the search icon, and one more row below it for its two buttons. That row lies over the page or panel, **and the page or panel gets the same room added at its top and is scrolled by the same amount:** so nothing on the screen moves, and what is under the call is reached by scrolling up. What it replaces in the bar is hidden from the keyboard too. The pointer and the focus stay where they were, also after it is answered: the cursor goes back to the same field. The person's line lights up where it is (P13). Two calls: the older, with «+1».

**L4c. The return strip:** one strip, only when something was left open: a visit, a booking, a patient not added yet, unsaved text, an answer we don't know. Computer: between the bar and the L4 row. Phone: above the bottom bar. Each is a sentence with its button: «حجز لم يكتمل: علي حسن [أكمل]». Three on the computer, one on the phone, then «+2». Not on today's list (its own strip shows the same) and not inside a visit.

**L4d. What people standing nearby may read.** Reception's screen is seen by others. On a list, in the call and in the strips: no visit type, no price or debt, nothing the patient said, no medical word. They are in the panel, which is opened on purpose. Exception: an alert the doctor chose to show reception («تحتاج كرسيًا متحركًا») stands on the line. Nothing remains in a search or panel after it is closed.

**L4e. No internet** is one part too, the same everywhere: a strip as wide as the page, directly under the bar, fill `ink`, text `surface`, the icon of no connection, the sentence at the start side. While it shows, buttons that record look disabled (P4) but can be pressed, and then say why; buttons that open or read stay as they are.

**L5. Width.** Lists up to `width-list`, records up to `width-page`, forms and settings up to `width-form`. Narrower content stays in the middle. Reading text no wider than `measure`.

**L6. Nothing scrolls sideways** at 320 px and wider. One thing scrolls: the page. A panel beside a list may scroll by itself.

**L7. Page, panel or window?**

| | When | Computer | Phone |
|---|---|---|---|
| Page | takes minutes, or people return to it by a link | the whole area under the bar | the same |
| Panel | a line's details and work, a booking, search results, waiting items: while the page behind stays readable and usable | `width-panel`, touching the bar, the end side and the bottom; round only at its two start corners (`radius-sheet`). The page narrows and keeps working. On a tablet it lies over the page's end side, and the page behind is inactive: a press on it closes the panel like its close button | everything under the top bar, which stays; no bottom bar. A back button returns to the same line |
| Window | one question that must be answered first, or up to 4 fields | centred, `width-dialog`, page behind darkened | sheet from the bottom, buttons always visible |

One panel at a time. Opening another closes the first with no question; if something was chosen or typed in it, it moves to the strip (L4a, L4c) and nothing is lost. A panel has the person's name at its top and on its button: «احجز لعلي حسن». Never a window over a window: the next step happens inside the same one. From any destination, at most 3 pages deep.

**L8. Back returns to the same place:** same scroll, same search, same open line. With a panel or window open, back closes only that. The browser's back button does the same.

**L9. Order on the page is order of need:** what decides the next act comes first, history after, rare things last. Reading starts at the start side and top.

**L10. Two levels only.** The common is visible, the rest is behind one «خيارات أكثر». No third level. On opening a page of work or settings, at most 7 fields and buttons are visible before it. Lines of a list, a section's «اعرض الكل», a setting's «غيّر» and the bar aren't counted.

## List: today's list, patients, staff

**L11. A line is a line, not a card.** `row-list` high on the computer, same columns in the same order for every line, separated by `line` or space. The list itself sits on one `surface`.
In the page's real area (1366×650, 390×700) at least 10 lines are visible on the computer and 5 on the phone, with the strip and the session line present. No heading row over the columns when each value explains itself; if one is needed it is at most 36 px, and never on the phone. *Why: an evening has 20 to 40 names; cards show five.*

**L12. Columns, from the start side:** the number or mark people look for, the name, what tells two people apart (the age), the state and since when, the reason if the order changed, marks, the action. State and number are heavier than the facts. When a panel is open the reasons and marks may go under the name; number, name, state and action stay. Numbers line up by their last digit. A column nobody acts on isn't there.

**L13. On the phone a line has two rows:** name and age on the first, state and reason on the second. The number at the start side and the action at the end side span both. Nothing that matters on the computer's line is dropped. A long name wraps and the line grows. A tablet uses the computer's line, `row-list` high there.

**L14. Pressing a line opens its panel beside the list,** the line stays marked with `surface-quiet` and a bar in `main` at its start side (never the tint of the person inside), and the list keeps working. Lines of a list that lead to a page of their own (staff, services, patients) open that page. The name in the line is the real button or link, so the keyboard and screen reader have it too.

**L15. Sorted by what comes next,** not by name, unless people look things up by name. Groups follow each other in a fixed order and need no headings when the state says it; a thin space separates them. Whoever goes ahead of the order carries the reason on the line.

**L16. Finished things move out of the way** but stay counted and one press away: «انتهى 6», «اعرض المتوقف (3)». Someone who finished and still owes is not finished.

**L17. When the list changes by itself** nothing jumps under the pointer or the focus. The line being used keeps its place on the screen; others move around it.

**L17a. After an act on a line** the focus and the eye go on: the focus moves to the line that is next to act on. The person just moved is named in the result line.

**L18. Long lists** show the first 50, then «اعرض 50 أخرى» with the total. Search appears when a list can pass 30 lines, except where the feature's document says otherwise.

## Record: a patient, a visit

**L19. The top says who.** Name in `text-name`, then what makes it certain (age, sex, file number), then alerts with their full text, then one line that answers the question asked most, if its section starts below the screen: the answer itself, not a link to it: «آخر زيارة 19 ديسمبر: ألم متكرر في الكتف، متابعة بعد أسبوعين». What waits for this person's answer stands beside the main action as a normal button with its icon: «نتيجة تنتظر ردك»; then the 4 or fewer actions used most, then «خيارات أكثر». On the phone the main action, at most one more that the phone is best at (a picture of a paper: «أضف ملفًا») and «خيارات أكثر»; the rest are inside it. After the subject was stopped, the head shows that state and its way back instead of actions that no longer apply; what is still open stays reachable and is called so. Name, facts and two short alerts fit in the first 40% of the page's real area on the computer, and in the first half on the phone. More or longer alerts push the rest down: they are never folded, cut or made smaller to fit.

**L20. While scrolling, the name and the number of alerts stay visible** in a slim strip. For who may see alerts it always says one of: «تنبيهان مهمان», «لا تنبيهات مسجلة», «جارٍ تحميل التنبيهات», «لم نستطع عرض التنبيهات». For others only the name. Pressing it returns to the top. *Why: nobody writes in the wrong person's file.*

**L21. Sections, one after another,** each on its own `surface` with its heading inside it at the top, a one-line summary, the last 3 items and «اعرض الكل». A fixed order. No tabs: they hide what is there. A section the person may not see is not mentioned.

**L22. Two columns only on the computer,** when the second holds short facts that are looked at, not worked in. On the phone it follows the first.

**L23. Values are read as text** with the label beside or above. Empty: «غير مسجل · أضفه» for who may add it. Editing is a press away, not a page full of fields.

## Form: something new, or editing

**L24. One column,** in the order people say things. Labels above fields. Fields that are one thought (day, month, year) may share a line.

**L25. Ask for what is needed now.** The rest is behind «خيارات أكثر» or later. Mark what is optional with the word «(اختياري)»; don't mark the required.

**L26. The button is at the end of the fields,** at the start side, «ليس الآن» after it. On the phone the pair stays at the bottom of the screen, above the keyboard, never covering a field.

**L27. An error is told after leaving the field,** never while typing the first time, and beside the field. On pressing save with errors: focus goes to the first, and the button's line says how many.

## Settings

**L27a. A thing with settings** (a member of staff, a service) is a settings page, `width-form` wide, with a block on top that says who or what it is: name in `text-name`, its state always as a mark (P11: «يعمل» as well as «متوقف»), the facts that tell it apart (job, mobile), what it may do in one line, and in its last row the act that ends or restores it (A9).

**L28. A page of lines, not a page of fields.** Each line: the name, the current value in words, and «غيّر». `row-setting` high. Pressing opens the edit of that one thing in place or in a window. Each thing is saved by itself. *Why: people come here rarely and change one thing. A long form with one save hides what is about to change.*

**L29. Every setting shows its current value and works without being touched.** A choice shows its options as sentences about the result, with «المقترح» on ours, not as technical names.

**L30. A change that waits for its date** is shown beside the value: «300 ج الآن · 350 ج من 1 يناير · [ألغِ التغيير]».

**L31. What needs attention** has a mark and a sentence that says what is missing. Not a colour alone.

**L32. The dangerous act** is in the block on top (A9), the same place for stop, turn on and delete. A setting that only narrows or removes something is changed like any other, with its window.

## Window

**L33.** One part, the same everywhere: `surface`, `radius-sheet`, `space-6` inside, title in `text-section` as plain text (it gets the focus but shows no ring: only what can be pressed or filled has an outline), the close button at the top end corner, then the body, then the buttons `space-6` below. One question. The buttons are at the start side, the act first. `Esc`, the close button and «ليس الآن» do the same and change nothing. A press outside closes it only if nothing was typed. If it is taller than the screen its body scrolls and the title and buttons stay.
