# PART — Parts of the interface

Source: [the parts' contract](../../design/ui-parts.md) and the [design rules](../../design/clinic-ui/SKILL.md) (numbers like A4, L33 and "decision 1" are from there). The parts are `ClinicHub.Web/src/ui`; the browser tests open them in the gallery (`e2e/harness/ui`), which needs no login.

"Phone" is 320 and 390 px, "tablet" 768, "computer" 1366. "Both looks" are `nasim` and `nabd`. "The page" is whoever uses the part.

## Every part in every state

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-001 | Given each part's page, Arabic and English, day and night, both looks, then axe finds no violation of WCAG 2.2 AA | P0 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), X1, X8 |
| PART-002 | Given the same at 320, 390, 768 and 1366 px, then nothing scrolls sideways, no text is cut, and no control is off the screen | P0 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), L6, X4 |
| PART-003 | Given every control, then it is at least 32 px both ways on the computer and 44 on phone and tablet | P0 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), X2, P2 |
| PART-004 | Given Tab from the first to the last control, then the order is the reading order, each shows its ring, and none is covered by a strip, a button row or the bottom bar | P0 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), X3, decision 9 |
| PART-005 | Given focus on the page, in the bar and in the call, then the ring's colour is `focus`, `bar-focus` and `on-call`; the title of a window or panel that gets the focus shows none | P1 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), X3 |
| PART-006 | Given 200% zoom, or the text spacing of WCAG 1.4.12, then no text is cut and no control is lost | P1 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), X4 |
| PART-007 | Given a text twice as long, in Arabic and English, then controls grow or wrap; Arabic letters are whole at top and bottom | P1 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), X14, X15 |
| PART-008 | Given Arabic and English, then the order in each part is mirrored; the back arrow turns; clock, check, phone and search icons don't | P1 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), X12, L2 |
| PART-009 | Given «دواء أ 500», «0100 000 0184» and «+100» in each part that takes a text, then their characters stand in the right order in both directions, and the phone number starts at the start side | P1 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), X13 |
| PART-010 | Given anything drawn elsewhere in the document (window, menu, tooltip, list, calendar), then it has the root's direction, language, look and attribute | P0 | ui | [ui-parts](../../design/ui-parts.md#for-all-parts), X11 |
| PART-011 | Given reduced motion, then every part arrives in place at once, and the call and the working mark don't move | P1 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), K17 |
| PART-012 | Given every part with its types, then the gallery has examples of it: a new part can't miss the sweep | P1 | unit | [ui-parts](../../design/ui-parts.md#for-all-parts) |
| PART-013 | Given `src/ui`, then it imports no module, no API client and no MUI | P0 | unit | [ui-parts](../../design/ui-parts.md#for-all-parts) |
| PART-014 | Given the parts' own words (close, back, undo, try again), when the language changes, then they change, and no part writes a word of its own outside the `ui` texts | P1 | ui | [ui-parts](../../design/ui-parts.md#for-all-parts) |

## Button

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-020 | Given each of the five kinds, then it is a real `button` of type `button` with its words as its name; a danger button on a page always has an icon | P1 | ui | [ui-parts](../../design/ui-parts.md#button), P1, X8 |
| PART-021 | Given each kind at rest, hover and pressed, day and night, then fill, text and edge are the names P1 and P4 give | P1 | e2e | [ui-parts](../../design/ui-parts.md#button), P1, P4 |
| PART-022 | Given an icon without a word, then its name is what is read, and its tooltip shows the same | P1 | ui | [ui-parts](../../design/ui-parts.md#button), P5 |
| PART-023 | Given a press whose answer is on its way, then the label stays, the mark appears within 100 ms, the width is the same, and the button is `aria-busy` | P1 | e2e | [ui-parts](../../design/ui-parts.md#button), P4, S16 |
| PART-024 | Given a disabled button, then it has `aria-disabled` and not `disabled`, Tab reaches it, its reason is written beside it and tied to it, and mouse, Enter and Space do nothing | P0 | ui | [ui-parts](../../design/ui-parts.md#button), P4, X10 |
| PART-025 | Given a button that is disabled without a reason, then it can't be written: the types refuse it, on a button, an icon button and a main button | P2 | ui | [ui-parts](../../design/ui-parts.md#button), P4 |
| PART-026 | Given words too long for one line, then they wrap to two lines before being cut | P1 | e2e | [ui-parts](../../design/ui-parts.md#button), P3 |
| PART-027 | Given no answer after 3 seconds, then the button says «ما زلنا نحاول. لا تضغط مرة أخرى.», read once; at 2.9 seconds it doesn't | P1 | ui | [ui-parts](../../design/ui-parts.md#button), A15, S16 |
| PART-030 | Given a press that is still working, when it is pressed again by mouse, touch, Enter and Space, then the act runs once | P0 | ui | [ui-parts](../../design/ui-parts.md#button), A4, decision 1 |
| PART-031 | Given an act that ended well, when the place its line had is pressed 0.25, 0.6, 1.5 and 2.9 seconds later, then nothing happens; at 3 seconds the next step acts | P0 | e2e | [ui-parts](../../design/ui-parts.md#button), A4, decision 1 |
| PART-032 | Given a success after which another line moves under the pointer, when the pointer presses there within 3 seconds, on the button, the number or something that opened, then nothing happens | P0 | e2e | [ui-parts](../../design/ui-parts.md#button), A4, decision 1 |
| PART-033 | Given a success by mouse, when the pointer leaves the line and comes back, then the next step acts before 3 seconds; by touch never before | P1 | e2e | [ui-parts](../../design/ui-parts.md#button), A4 |
| PART-034 | Given an act by keyboard that ended well, when Enter or Space comes 0.9 seconds after it anywhere in the list, then nothing happens; at 1 second it acts | P0 | ui | [ui-parts](../../design/ui-parts.md#button), A4, decision 1 |
| PART-035 | Given Enter held down, then the act runs once however long it is held | P0 | ui | [ui-parts](../../design/ui-parts.md#button), A4 |
| PART-036 | Given the quiet time of one line, when another line's button is pressed by mouse, then it acts; the focus and scrolling go on | P1 | e2e | [ui-parts](../../design/ui-parts.md#button), A4, S16 |
| PART-037 | Given an act that failed, then its button is in the same place and acts again at once by mouse | P1 | ui | [ui-parts](../../design/ui-parts.md#button), A15 |

## Fields

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-038 | Given a PIN field, then its digits are hidden, the number keyboard opens, and Arabic digits are taken as 0 to 9 | P1 | ui | [ui-parts](../../design/ui-parts.md#fields) |
| PART-040 | Given each kind of field, then its label is its name and stands above it (beside a switch and a checkbox); a press on the label of a field that is one control puts the focus in it | P0 | ui | [ui-parts](../../design/ui-parts.md#fields), P6 |
| PART-041 | Given help and an error together, then both show, both are tied to the field, it is marked invalid, and the error has an icon and a sentence | P0 | ui | [ui-parts](../../design/ui-parts.md#fields), P6, X10 |
| PART-042 | Given a group of choices with an error or a help, then they are tied to the group, which has its name | P1 | ui | [ui-parts](../../design/ui-parts.md#fields), X10 |
| PART-043 | Given an optional field, then it says «(اختياري)»; a required one has no mark | P2 | ui | [ui-parts](../../design/ui-parts.md#fields), L25 |
| PART-044 | Given a field that is left, then the page is told, once, and not while typing | P1 | ui | [ui-parts](../../design/ui-parts.md#fields), L27 |
| PART-045 | Given a read-only field, then its value stands as text with its label, «—» for none, and there is no field | P1 | ui | [ui-parts](../../design/ui-parts.md#fields) |
| PART-046 | Given a number field, then the phone shows the number keyboard, there are no up and down arrows, and the wheel and the arrow keys don't change the value | P1 | ui | [ui-parts](../../design/ui-parts.md#fields), P7 |
| PART-047 | Given «٣٥٠», `350` and « 3 5 0 » typed in a number field, then the value is 350; after leaving, thousands have a comma and the digits are 0 to 9; empty is no value | P0 | ui | [ui-parts](../../design/ui-parts.md#fields), P7 |
| PART-048 | Given «٠١٠٠ ٠٠٠ ٠١٨٤», `0100-000-0184` and `+20 100 000 0184` typed or pasted in a phone field, then the page gets only the digits and a leading `+` | P0 | ui | [ui-parts](../../design/ui-parts.md#fields), P7 |
| PART-283 | Given a number with more digits after the point than the field takes, then those are refused, never joined to the number («12.5» in whole numbers is 12); a minus counts only where numbers below zero are allowed | P0 | unit | [ui-parts](../../design/ui-parts.md#fields), P7 |
| PART-049 | Given 2 to 5 choices, then all show; one Tab enters the group, arrows move and choose, mirrored in Arabic | P1 | ui | [ui-parts](../../design/ui-parts.md#fields), P8, X6 |
| PART-050 | Given choices without a value, then none is chosen, and that is not an error until saving | P0 | ui | [ui-parts](../../design/ui-parts.md#fields), A5 |
| PART-051 | Given a chosen option, then it has a check, an edge and a tint, not colour alone | P1 | e2e | [ui-parts](../../design/ui-parts.md#fields), P8, K6 |
| PART-052 | Given 6 to 15 options, then a list opens, arrows and typing find an option, Enter takes it, Esc closes without change and gives the focus back | P1 | ui | [ui-parts](../../design/ui-parts.md#fields), P8 |
| PART-053 | Given a search field, when typing, then results show; ArrowDown goes to the first, Enter takes the marked one, and with none marked does nothing; Esc closes the list and keeps the text; the number of results is read out | P0 | ui | [ui-parts](../../design/ui-parts.md#fields), P23, X6 |
| PART-054 | Given a search, then the part shows exactly the results the page gives, in their order, and filters none | P0 | ui | [ui-parts](../../design/ui-parts.md#fields), P23 |
| PART-055 | Given a search with nothing found and one still on its way, then each says so in its own words, and the text stays | P1 | ui | [ui-parts](../../design/ui-parts.md#fields), P23, A15 |
| PART-056 | Given text being composed on a keyboard with suggestions, when Enter ends the word, then nothing is chosen or sent | P2 | ui | [ui-parts](../../design/ui-parts.md#fields), P8 |
| PART-057 | Given a switch, then it says it is a switch and whether it is on, Space and Enter turn it once, and it shows its state by more than colour | P1 | ui | [ui-parts](../../design/ui-parts.md#fields), P8, X8 |
| PART-059 | Given a checkbox, then Space ticks it, Enter doesn't, and a press on its words does | P1 | ui | [ui-parts](../../design/ui-parts.md#fields), P8, X6 |
| PART-060 | Given a money field, then its unit is beside it, is part of what a screen reader says, and can't be typed over | P1 | ui | [ui-parts](../../design/ui-parts.md#fields), P9 |
| PART-061 | Given money of 0, `1,200` and «١٢٠٠», then the values are 0, 1200 and 1200; the currency is read by its full name | P1 | ui | [ui-parts](../../design/ui-parts.md#fields), P9, P7 |
| PART-062 | Given a date field with near days, then they are choices with their words («اليوم», «غدًا», the weekday with its date), and «يوم آخر» opens the typed date and the month | P1 | ui | [ui-parts](../../design/ui-parts.md#fields), P10 |
| PART-063 | Given the month, then arrows move by day (mirrored in Arabic) and week, Page Up and Down by month, Home and End in the week, which starts on Saturday in both languages; Enter takes the day; each day is read with its full date | P0 | ui | [ui-parts](../../design/ui-parts.md#fields), P10, X6 |
| PART-064 | Given 24, 12 and 2026 typed in the day, month and year, in Arabic or Latin digits, then the day is `2026-12-24`; a day half typed is none | P0 | ui | [ui-parts](../../design/ui-parts.md#fields), P10 |
| PART-065 | Given a device whose clock says another day, then «اليوم» and «غدًا» are those of the day the page gives, also over a month's and a year's end and in the month itself | P0 | ui | [ui-parts](../../design/ui-parts.md#fields), P10 |
| PART-066 | Given a day outside the least and the most, then it can't be chosen | P1 | ui | [ui-parts](../../design/ui-parts.md#fields), P10 |
| PART-067 | Given a field that is drawn again with an error, then the text and the cursor stay | P0 | ui | [ui-parts](../../design/ui-parts.md#fields), A15 |

## State mark, count, tooltip, placeholder

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-070 | Given each state mark, then its word is read and its icon isn't | P1 | ui | [ui-parts](../../design/ui-parts.md#state-mark), P11 |
| PART-071 | Given 0, 1, 2, 3, 10, 11, 99 and 100 waiting for a reply, then the bell's name is the right Arabic and English plural, in the digits 0 to 9 | P1 | ui | [ui-parts](../../design/ui-parts.md#frame), P17 |
| PART-072 | Given the bell with 0, 1, 12, 99 and 100, then no badge at 0, then 1, 12, 99 and «99+» | P1 | ui | [ui-parts](../../design/ui-parts.md#frame), P17 |
| PART-073 | Given the bell's badge in Arabic and English, then it is at the outer upper corner and covers at most a quarter of the icon | P1 | e2e | [ui-parts](../../design/ui-parts.md#frame), P17 |
| PART-074 | Given an icon button, when it is hovered or focused by keyboard, then the tooltip shows its name, isn't read, and Esc hides it without closing the window around it | P1 | ui | [ui-parts](../../design/ui-parts.md#tooltip), P18 |
| PART-075 | Given a placeholder, when the content comes, then nothing on the page moves (0 px), at 320 and 1366 px | P1 | e2e | [ui-parts](../../design/ui-parts.md#placeholder), P20 |
| PART-076 | Given a wait, then nothing shows under 300 ms, then the blocks, after 2 seconds «جارٍ التحميل», which is read out, and after 10 seconds the page is told, once | P1 | ui | [ui-parts](../../design/ui-parts.md#placeholder), P20 |
| PART-077 | Given placeholders, then they aren't read | P2 | ui | [ui-parts](../../design/ui-parts.md#placeholder), X9 |
| PART-078 | Given a count, then the number and what it counts are read as one text | P2 | ui | [ui-parts](../../design/ui-parts.md#count) |

## Menu

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-080 | Given a menu, a list and a calendar whose button is at each corner and edge, at 320 and 1366 px, both directions, then all of it is on the screen | P0 | e2e | [ui-parts](../../design/ui-parts.md#menu), P21, decision 8 |
| PART-081 | Given a menu taller than the screen, then it scrolls inside and its last item can be reached by arrows and by touch | P1 | e2e | [ui-parts](../../design/ui-parts.md#menu), P21, decision 8 |
| PART-082 | Given a menu opened by mouse, Enter, Space and ArrowDown, then the focus is on its first item; arrows wrap at both ends; Home and End work | P0 | ui | [ui-parts](../../design/ui-parts.md#menu), P21 |
| PART-083 | Given an open menu, then Esc closes it and gives the focus to its button; Tab closes it and goes on; a press outside closes it and does nothing else | P0 | ui | [ui-parts](../../design/ui-parts.md#menu), P21, decision 9 |
| PART-084 | Given a menu's button, then it says that it opens a menu and whether it is open | P1 | ui | [ui-parts](../../design/ui-parts.md#menu), X8 |
| PART-085 | Given items that open a window and a dangerous one, then the first end in «…», and the dangerous one is last, after a separator, wherever it was given | P1 | ui | [ui-parts](../../design/ui-parts.md#menu), P21, A9 |
| PART-086 | Given the menu of a line, then its button is «⋯», named «خيارات أكثر» with whose it is | P1 | ui | [ui-parts](../../design/ui-parts.md#menu) |
| PART-087 | Given an item whose act removes the menu's button, then the focus goes to what took its place | P0 | ui | [ui-parts](../../design/ui-parts.md#menu), X7, decision 9 |
| PART-088 | Given an open list of a field in a window, when the window's button or the place beside the window is pressed, by mouse and by touch, then only the list closes; the next press acts | P0 | e2e | [ui-parts](../../design/ui-parts.md) (A press outside) |
| PART-089 | Given the results of a search or a date field's open month, when something outside is pressed, then it is pressed; the results close and the month stays | P1 | e2e | [ui-parts](../../design/ui-parts.md) (A press outside) |

## Window

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-090 | Given a window opens, then it is a dialog named by its title, and the focus is on the title; for an act that can't be taken back it is on «ليس الآن» | P0 | ui | [ui-parts](../../design/ui-parts.md#window), L33, A10 |
| PART-091 | Given a dangerous window just opened, when Enter is pressed, then nothing is done | P0 | ui | [ui-parts](../../design/ui-parts.md#window), A10, decision 7 |
| PART-092 | Given the focus in a field (other than the PIN) or a choice of the window, when Enter is pressed, then the act isn't done; on the act's button it is, once | P0 | ui | [ui-parts](../../design/ui-parts.md#window), A10, decision 7 |
| PART-093 | Given a window with a PIN, when Enter is pressed in the PIN, then the act is done, once; Enter in another field of the same window still does nothing | P0 | ui | [ui-parts](../../design/ui-parts.md#window), A10 |
| PART-094 | Given a window, then Esc, the close button and «ليس الآن» each close it and change nothing | P0 | ui | [ui-parts](../../design/ui-parts.md#window), L33 |
| PART-095 | Given nothing typed, then a press outside closes it; given something typed, it doesn't | P0 | ui | [ui-parts](../../design/ui-parts.md#window), L33 |
| PART-096 | Given an open window, then Tab and Shift+Tab stay in it, and the page behind can't be reached by keyboard, pointer or screen reader | P0 | e2e | [ui-parts](../../design/ui-parts.md#window), L33 |
| PART-097 | Given it closes, then the focus is on what opened it, or, when that is gone, on the page's heading; never on nothing | P0 | ui | [ui-parts](../../design/ui-parts.md#window), X7, decision 9 |
| PART-098 | Given a body taller than the screen, then only it scrolls; title and buttons stay, and the focused field is never under them | P0 | e2e | [ui-parts](../../design/ui-parts.md#window), L33, decision 9 |
| PART-099 | Given a phone, then the window is a sheet from the bottom with its buttons on the screen, also with the on-screen keyboard's height taken away | P0 | e2e | [ui-parts](../../design/ui-parts.md#window), L7, L33 |
| PART-100 | Given Arabic and English, then the act is first at the start side, «ليس الآن» after it, and the close button at the end corner | P1 | e2e | [ui-parts](../../design/ui-parts.md#window), L33 |
| PART-102 | Given the act is working, when Esc, the close button or a press outside comes, then the window stays, and the act isn't done twice | P0 | ui | [ui-parts](../../design/ui-parts.md#window), A15, decision 5 |
| PART-103 | Given a window for an act that can't be taken back, then «لا يمكن الرجوع.» stands alone above the buttons; another window doesn't say it | P0 | ui | [ui-parts](../../design/ui-parts.md#window) |

## Panel

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-110 | Given a panel opens, then the focus is in its first field; without fields, on its title | P0 | ui | [ui-parts](../../design/ui-parts.md#panel), X7 |
| PART-111 | Given an open panel on the computer, then it is at the end side, `width-panel` wide, nothing is darkened, and the page beside it can be scrolled and pressed | P0 | e2e | [ui-parts](../../design/ui-parts.md#panel), P19, L7 |
| PART-112 | Given a tablet, then the panel lies over the page's end side; given a phone, it fills everything under the top bar and has a back button | P1 | e2e | [ui-parts](../../design/ui-parts.md#panel), L7 |
| PART-113 | Given a long panel, then its button row stays at its bottom, and the focused field is never under it | P0 | e2e | [ui-parts](../../design/ui-parts.md#panel), P19, decision 9 |
| PART-114 | Given Esc, the close button or the phone's back button, then only the panel closes, and the page keeps its scroll and the focus returns to what opened it | P0 | e2e | [ui-parts](../../design/ui-parts.md#panel), L8, X7 |
| PART-116 | Given a menu or window opened from a panel, then the first Esc closes that, the second the panel | P1 | ui | [ui-parts](../../design/ui-parts.md#panel), X6 |
| PART-117 | Given the panel that was open before, then the way back to it is the first of the panel's buttons; the caller's panel and an ordinary one are both regions named by their title | P1 | ui | [ui-parts](../../design/ui-parts.md#panel) |
| PART-118 | Given an open panel on a tablet, then the page behind it, a search in it too, can't be reached by keyboard, pointer or screen reader; a press on it closes the panel as its close button does and does nothing to what was pressed; on the computer the same press acts on the page and the panel stays | P0 | e2e | [ui-parts](../../design/ui-parts.md#panel), L7 |

## Strips

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-120 | Given 7 waiting things, then the computer shows the first 3 and the phone the first; the rest are a button with their number in words, which opens them; none hidden: no such button | P1 | ui | [ui-parts](../../design/ui-parts.md#strips), L4a, decision 8 |
| PART-121 | Given the same at 320 px, both directions, then they wrap, every button is whole and on the screen; the no-internet strip is as wide as the page | P0 | e2e | [ui-parts](../../design/ui-parts.md#strips), L4a, decision 8 |
| PART-122 | Given nothing waiting, then there is no strip | P1 | ui | [ui-parts](../../design/ui-parts.md#strips), L4c |
| PART-123 | Given no internet, then its strip is a status with the page's sentence | P1 | ui | [ui-parts](../../design/ui-parts.md#strips), L4e, S15 |

## Result message

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-130 | Given an act done, then the message has, in this order, the number, the sentence, «تراجع», at most two next steps, close | P1 | ui | [ui-parts](../../design/ui-parts.md#result-message), P16 |
| PART-131 | Given the page is scrolled to its top, middle and end, on computer and phone, then the message and «تراجع» are whole on the screen and can be pressed | P0 | e2e | [ui-parts](../../design/ui-parts.md#result-message), P16, decision 4 |
| PART-132 | Given a panel that fills the phone, scrolled to its end, then the message stands at its top, on the screen, and can be pressed | P0 | e2e | [ui-parts](../../design/ui-parts.md#result-message), P16, decision 4 |
| PART-133 | Given the message shows, then what it replaces is hidden from sight, keyboard and screen reader, and comes back when it leaves; the page's own button stays | P1 | ui | [ui-parts](../../design/ui-parts.md#result-message), P16 |
| PART-134 | Given a result, then it is still there after 10 seconds, a minute and an hour, unless the page takes it away | P0 | ui | [ui-parts](../../design/ui-parts.md#result-message), A11 |
| PART-135 | Given a second result, then only it shows, with its own way back | P0 | ui | [ui-parts](../../design/ui-parts.md#result-message), A11, decision 3 |
| PART-136 | Given a press that did two things, when «تراجع» is pressed, then the one way back is called once and carries both; pressed twice, still once | P0 | ui | [ui-parts](../../design/ui-parts.md#result-message), A11, decision 3 |
| PART-137 | Given an act by keyboard, then the focus never goes by itself to «تراجع» or to the opposite act | P0 | ui | [ui-parts](../../design/ui-parts.md#result-message), A4, X7, decision 9 |
| PART-138 | Given «تراجع» or close has the focus, when the message leaves, then the focus isn't lost to nothing | P0 | ui | [ui-parts](../../design/ui-parts.md#result-message), X7, decision 9 |
| PART-139 | Given no result yet, then one empty polite region is there already; each new id puts its sentence in it, without the buttons' words; the same sentence with a new id is read again | P0 | ui | [ui-parts](../../design/ui-parts.md#result-message), X9 |
| PART-140 | Given an act that failed, then it is an alert, and its act is «حاول مرة أخرى», never «تراجع» | P0 | ui | [ui-parts](../../design/ui-parts.md#result-message), A15, X9 |
| PART-141 | Given an answer that never came, then its act is «تأكد الآن», it is neither an alert nor told as done, and it is there again after the part was removed and shown | P0 | ui | [ui-parts](../../design/ui-parts.md#result-message), A15, decision 5 |

## The doctor's call

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-150 | Given someone is typing, when a call comes, then the focus, the cursor and the text stay, and the next letter goes into the field | P0 | e2e | [ui-parts](../../design/ui-parts.md#the-doctors-call), L4b, decision 10 |
| PART-151 | Given a page scrolled to the top, middle and end, with and without a panel, on computer and phone, when a call comes, then nothing outside the bar moves on the screen (0 px); the same when it is answered | P0 | e2e | [ui-parts](../../design/ui-parts.md#the-doctors-call), L4b, decision 10 |
| PART-152 | Given a phone, then what lies under the call can be reached by scrolling up | P1 | e2e | [ui-parts](../../design/ui-parts.md#the-doctors-call), L4b |
| PART-153 | Given a call, when it is answered by mouse, then the focus goes back to the same field at the same place in the text | P0 | e2e | [ui-parts](../../design/ui-parts.md#the-doctors-call), L4b, decision 10 |
| PART-154 | Given a call, then it is read out once for its id, politely, and drawing it again reads nothing | P1 | ui | [ui-parts](../../design/ui-parts.md#the-doctors-call), L4b, X9 |
| PART-155 | Given two calls, then the older shows with «+1»; with one there is no such mark | P1 | ui | [ui-parts](../../design/ui-parts.md#the-doctors-call), L4b |
| PART-156 | Given day and night, then the call has the same colours; it breathes four times and is still | P1 | e2e | [ui-parts](../../design/ui-parts.md#the-doctors-call), P13 |
| PART-157 | Given a call on the computer, then the search shrinks to its icon, unless someone is typing in it; the destinations keep their places | P1 | e2e | [ui-parts](../../design/ui-parts.md#the-doctors-call), L4b |
| PART-158 | Given a name of 60 letters at 320 px, then the number and both buttons are whole | P1 | e2e | [ui-parts](../../design/ui-parts.md#the-doctors-call), L4b, decision 8 |
| PART-159 | Given a panel on a phone with a call or a result over its top, when its back button gets the focus by keyboard, then it is not covered | P1 | e2e | [ui-parts](../../design/ui-parts.md#panel), X7 |

## Frame

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-160 | Given the frame, then its parts come in the order of the contract, with a banner, a named navigation and a main; the open destination is the current page; a plain press is the page's and one with Ctrl the browser's | P1 | ui | [ui-parts](../../design/ui-parts.md#frame), L1, X8 |
| PART-161 | Given the bar gets narrower down to 1100 px, then the search becomes an icon first, then «مشكلة أو طلب» and «اقفل أو بدّل», and no destination's word is cut | P1 | e2e | [ui-parts](../../design/ui-parts.md#frame), L1 |
| PART-162 | Given 3, 4, 5 and 6 destinations below 1100 px, then the bottom bar shows at most 4 and «المزيد», whose menu holds the rest | P1 | ui | [ui-parts](../../design/ui-parts.md#frame), L2 |
| PART-163 | Given the on-screen keyboard is open, then the bottom bar is hidden, and comes back after it | P1 | e2e | [ui-parts](../../design/ui-parts.md#frame), L2 |
| PART-164 | Given the first Tab, then «اذهب إلى المحتوى» shows, and Enter puts the focus in the content, past the bar | P0 | e2e | [ui-parts](../../design/ui-parts.md#frame), X5 |
| PART-165 | Given the back button, then it is a link named by its word, and a plain press is the page's, once | P1 | ui | [ui-parts](../../design/ui-parts.md#frame), L4, L8 |
| PART-166 | Given a logo on its way, one that has come and one that failed, then the clinic's name has the same place in all three and nothing on the page moves; the failed one's letter stands beside the name | P1 | e2e | [ui-parts § The clinic's mark](../../design/ui-parts.md#the-clinics-mark), S18 |
| PART-167 | Given a clinic's name of 60 letters, Arabic and English, at 320 px, then the search and the bell are whole | P1 | e2e | [ui-parts](../../design/ui-parts.md#frame), L2, X4 |

## Booking panel

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-170 | Given the panel in Arabic, when a person finds a name, chooses, takes a date, types a price and presses the main button by keyboard alone, then it is done once, and the focus was never lost on the way | P0 | e2e | [ui-parts](../../design/ui-parts.md#the-gallery), X5 |
| PART-171 | Given 390 and 320 px with the on-screen keyboard's height taken away, then in each step the focused field, its open results or calendar and the main button are on the screen, and none covers another | P0 | e2e | [ui-parts](../../design/ui-parts.md#the-gallery), decision 8 |
| PART-172 | Given the same by touch, in English, and at night, then it is done as well | P1 | e2e | [ui-parts](../../design/ui-parts.md#the-gallery) |

## Small states and words

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-198 | Given five destinations at 1100, 1140, 1180, 1280, 1366 and 1440 px, Arabic and English, then they stand in one row and the bar is as high as ever, with a call too; no words wrap; at 1100 the search is an icon and opens from it | P0 | e2e | [ui-parts](../../design/ui-parts.md#frame), L1, L4b |
| PART-199 | Given a window whose act wasn't done, or nobody knows, then the page's sentence stands above the buttons and is read out, the window stays, and the sentence goes when the page takes it away; on the phone it is all on the screen | P0 | ui+e2e | [ui-parts](../../design/ui-parts.md#window), A15 |
| PART-200 | Given a year typed with two digits, when the typed date is left, then the field is wrong with its own sentence, the page gets no day, and four digits make it right | P0 | ui | [ui-parts](../../design/ui-parts.md#fields), P10 |
| PART-201 | Given no internet and an open panel, then on the phone the sentence stands at the panel's top, over its title; on tablet and computer the page's own shows and the panel has none | P1 | e2e | [ui-parts](../../design/ui-parts.md#panel), L4e |
| PART-202 | Given a switch whose answer is on its way, then it keeps its state, shows that it works and takes no press; done, it has the new state; not done, unknown or failed, the old one, and it can be pressed again at once | P0 | ui | [ui-parts](../../design/ui-parts.md#fields), A15 |
| PART-203 | Given a search that failed, then its list says so and never that nothing was found or that it is loading, reads it out, and offers «حاول مرة أخرى» by mouse, Tab and ArrowDown; the text stays, and new results show | P0 | ui | [ui-parts](../../design/ui-parts.md#fields), A15 |
| PART-204 | Given a menu's item under the pointer, then the dangerous one has the tint of danger and another the quiet one of the look, which changes while it is pressed | P1 | e2e | [ui-parts](../../design/ui-parts.md#menu), P21, K3 |
| PART-205 | Given the system's own colours, then the chosen option differs from the others, a switch that is on from one that is off, and its thumb from the switch | P1 | e2e | [ui-parts](../../design/ui-parts.md#fields) |
| PART-206 | Given an act with a `name` in any part, then that is its button's name, and it holds the words that are seen | P1 | ui | [ui-parts](../../design/ui-parts.md#for-all-parts), X8 |
| PART-207 | Given 390 and 320 px, Arabic and English, then the icons of the bottom bar stand on one line, whether the words under them take one row or two | P1 | e2e | [ui-parts](../../design/ui-parts.md#frame), L2 |
| PART-208 | Given a date field that has its day, then the typed date shows and the month waits behind «اعرض الشهر», whose press loses no focus; without a day the month is open | P1 | ui | [ui-parts](../../design/ui-parts.md#fields), X7 |
| PART-209 | Given Arabic and English, then the frame and the call say the words of the list: «مشكلة أو طلب» / "Problem or request", «اقفل أو بدّل» / "Lock or switch user", «المزيد» / "More", «مطلوب الآن» / "Patient called now" | P1 | ui | [words](../../design/clinic-ui/reference/words.md), W6a, W11 |
| PART-210 | Given the bar's search with nothing typed, then the field shows what can be searched for, which is its name too | P1 | ui | [ui-parts](../../design/ui-parts.md#frame), P6 |
| PART-211 | Given a sentence with a phone number in each part that takes a text, at 320 px, then the number is never broken over two lines | P1 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), X13 |
| PART-212 | Given a page that opens with a call, when the call then grows (its font arrives late), then the page doesn't scroll and starts right below the call | P1 | e2e | [ui-parts](../../design/ui-parts.md#frame), L4b |
| PART-213 | Given the bar gets narrower down to 1100 px, then the search becomes an icon first and only then the buttons at the bar's end; these keep their whole words as their names and do the same | P1 | e2e | [ui-parts](../../design/ui-parts.md#frame), L1, P18 |
| PART-214 | Given the buttons at the bar's end as icons, Arabic and English, when one is under the mouse or focused by keyboard, then a tooltip says its words; given them as words, then there is no tooltip | P1 | e2e | [ui-parts](../../design/ui-parts.md#frame), P18 |
| PART-215 | Given each width round the one where the search or the buttons at the bar's end change, when the window comes to it from a wider and from a narrower one, then the bar is the same | P1 | e2e | [ui-parts](../../design/ui-parts.md#frame), L1 |
| PART-216 | Given a frame that doesn't know yet whether there is a call, when the first answer brings one, then the page doesn't scroll and its title is below the call | P1 | e2e | [ui-parts](../../design/ui-parts.md#frame), L4b |
| PART-217 | Given the same, when the first answer is that there is none and a call comes later, then nothing outside the bar moves, on computer and phone | P1 | e2e | [ui-parts](../../design/ui-parts.md#frame), L4b |
| PART-218 | Given a page that opened with a call in a tight bar, when the call leaves, then the bar stands as on a page that never had one, and nothing under it moves | P1 | e2e | [ui-parts](../../design/ui-parts.md#frame), L4b |
| PART-219 | Given a dangerous item of a menu, when it is pressed, then it looks different from when the pointer is only on it | P1 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts) (States), P21 |
| PART-220 | Given a call and the focus on «اقفل أو بدّل», when the window gets narrower and the call goes under the bar, or wider and it comes back, then the focus stays on that button; Tab comes to the call after it when the call is under the bar, and before it when it is in the bar | P1 | e2e | [ui-parts](../../design/ui-parts.md#frame), X3, X7 |

## After an act, and what is wrong

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-191 | Given a window closed by its act over a list, when its place is pressed again 0.3, 0.6 and 2.9 seconds later, by mouse or touch, then nothing under it is pressed; at 3 seconds it is. Closed without its act, a press there does nothing for half a second, the time of a double press; after that it acts | P0 | e2e | [ui-parts](../../design/ui-parts.md), A4 |
| PART-192 | Given a window closed by its act, when Enter comes 0.35 and 0.9 seconds later, then it doesn't open again; at 1 second it does. Closed without its act, Enter opens it at once | P0 | ui | [ui-parts](../../design/ui-parts.md), A4 |
| PART-194 | Given a menu item whose act still runs, when it is chosen again, then the act runs once and it shows that it works; after the answer it can be chosen again | P0 | ui | [ui-parts](../../design/ui-parts.md), A4 |
| PART-195 | Given a day that doesn't exist typed (31 11, 31 2, 31 4, 29 2 of a common year), then the page never gets another day, what was typed stays, and the field is wrong with its sentence | P0 | ui | [ui-parts](../../design/ui-parts.md), P10 |
| PART-196 | Given a pressed button that goes away, at once or after its answer, in a list, in a guard or alone, then the focus is on what took its place, else on the section's heading | P0 | ui | [ui-parts](../../design/ui-parts.md), X7 |
| PART-197 | Given a field whose error appears, or goes, when it is left, when the button under it is pressed, by mouse and by touch, then the press counts, once | P0 | e2e | [ui-parts](../../design/ui-parts.md), A15 |

## One Frame, and what an act answers

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-180 | Given one Frame round the application, when a page puts a panel, a main button and a return strip anywhere in its content, then each leaves it for the Frame's place and goes with the page; outside a Frame they stand where the page put them | P0 | ui | [ui-parts](../../design/ui-parts.md#frame) |
| PART-181 | Given a search being typed and a call on the bar, when the page changes, then both are the same ones, with the text, and the call isn't read out again | P0 | ui | [ui-parts](../../design/ui-parts.md#frame) |
| PART-182 | Given a panel in a page's content at 390, 900 and 1366 px, then it is on the screen with the focus in it and its button works; it leaves with the page | P0 | e2e | [ui-parts](../../design/ui-parts.md#panel) |
| PART-183 | Given an open panel scrolled down, when it is about another person, then it is at its top with the focus as on opening and its content new, and closing returns to the line that opened the last one; the same person drawn again moves nothing | P0 | ui+e2e | [ui-parts](../../design/ui-parts.md#panel) |
| PART-184 | Given `onClear` on a field of choices or a list, then a button beside it empties it by mouse and keyboard, the page is told once and the focus goes to the choice; with nothing chosen or without `onClear` there is no such way | P1 | ui | [ui-parts](../../design/ui-parts.md#fields) |
| PART-185 | Given an empty text, a day with a time, 30 February or words, then `dayOf` gives null; given such a value at run time, then the field is empty, the browser's error reporting gets it and the page isn't told of a change | P0 | unit+ui | [ui-parts](../../design/ui-parts.md#fields) |
| PART-186 | Given an act of any part that answers `notDone`, then it acts again at once, in a guard too; after `unknown`, as after a done one, the guard keeps the place | P0 | ui | [ui-parts](../../design/ui-parts.md#for-all-parts), A15 |
| PART-187 | Given an act of any part that fails as nobody expected, then the browser's error reporting gets it, once, and it counts as not done | P0 | ui | [ui-parts](../../design/ui-parts.md#for-all-parts) |
| PART-188 | Given no internet and something left open, then the strip of the one is under the bar and the return strip in its own place, apart, on computer and phone | P1 | e2e | [ui-parts](../../design/ui-parts.md#frame), L4c, L4e |
| PART-189 | Given no internet, then what records something looks disabled, takes the press, doesn't act and says why, at each press; what opens or reads works on; when the internet is back it acts | P0 | ui | [ui-parts](../../design/ui-parts.md#for-all-parts), L4e |
| PART-190 | Given a form with two wrong fields, when its act calls `focusFirstWrong`, then the focus is in the first one in the order of the page, with its error, clear of the title and the buttons; the same in a panel and a window; with none wrong nothing moves | P1 | ui+e2e | [ui-parts](../../design/ui-parts.md#fields), L27 |
| PART-230 | Given a line's menu in a guarded list, on the page or in a panel, when an item takes the line away, at once, after its answer or after an answer of more than 3 seconds, and Enter or Space comes 0.9 seconds later, then nothing is pressed; at 1 second it acts. A key held through that second presses nothing until it is released. After an item that isn't done, Enter opens the menu again at once. Space pressed in that second and released after it presses nothing | P0 | ui+e2e | [ui-parts](../../design/ui-parts.md#menu), A4 |
| PART-231 | Given a menu in a panel, when its item closes the panel or goes on to another person and Enter comes 0.9 seconds later, then nothing is pressed anywhere; at 1 second it acts | P0 | ui | [ui-parts](../../design/ui-parts.md#panel), A4 |
| PART-232 | Given a pressed button in a panel's content, in a section of it without a heading or in its `buttons`, that goes away, on computer, tablet and phone, then the focus is on what took its place, else on the panel's title, never on the page behind and never lost | P0 | ui+e2e | [ui-parts](../../design/ui-parts.md#button), X7, decision 9 |
| PART-233 | Given a panel that a button in it, a menu in it or a window over it took on to another person, when it closes, then the focus is on the line that opened it; when another line was pressed meanwhile, on that line | P0 | ui | [ui-parts](../../design/ui-parts.md#panel), X7 |
| PART-234 | Given a destination of the phone's bottom bar or of «المزيد» pressed by keyboard, when its page has a main button that takes the bar away, then the focus is on what took its place or on the page's heading, never lost | P0 | ui | [ui-parts](../../design/ui-parts.md#button), X7, decision 9 |
| PART-235 | Given a date field whose month didn't come, when «حاول مرة أخرى» fails too, then the person is told, and it can be pressed again at once, in a guard too | P1 | ui | [ui-parts](../../design/ui-parts.md#for-all-parts) |
| PART-236 | Given no internet and a switch that records, when it is pressed by mouse, on its words or by keyboard, then it looks disabled, doesn't turn and says why, at each press; when the internet is back it turns. A switch without `records` works on | P0 | ui | [ui-parts](../../design/ui-parts.md#for-all-parts), L4e |
| PART-237 | Given Enter or Space held down, then on the menu's button it opens the menu and presses no item, and on an item the act runs once and the menu doesn't open again | P0 | ui+e2e | [ui-parts](../../design/ui-parts.md#menu), A4 |
| PART-238 | Given a line's menu in a guarded list, when an item took the line away and its place is pressed by mouse or touch, then nothing there acts for 3 seconds, or until the mouse leaves; after an item that isn't done the line acts at once where the menu didn't stand | P0 | e2e | [ui-parts](../../design/ui-parts.md#menu), A4 |
| PART-239 | Given a menu anywhere, when an item is pressed twice, by mouse or touch, then its act runs once, and for 3 seconds nothing that lies under the item is pressed | P0 | e2e | [ui-parts](../../design/ui-parts.md#menu), A4 |
| PART-240 | Given a line's menu that lies over the next lines of a guarded list, when an item is pressed and 0, 100 or 200 ms later the same place or another item's is pressed, by mouse or touch, then only the first act runs and no line under it is reached; so for 3 seconds everywhere the menu stood, or until the mouse leaves | P0 | e2e | [ui-parts](../../design/ui-parts.md#menu), A4 |
| PART-242 | Given an item that answers `notDone`, when the place where its menu stood is pressed, by mouse or touch, then nothing under it acts for 3 seconds from the answer, or until the mouse leaves; the menu opens again at once and its item acts | P0 | e2e | [ui-parts](../../design/ui-parts.md#menu), A4 |
| PART-243 | Given a menu opened again within 3 seconds after an act of it, then an item in the same place takes its press, by mouse and touch | P1 | e2e | [ui-parts](../../design/ui-parts.md#menu) |
| PART-244 | Given Enter or Space held down on a button, an icon button, a main button, the button beside it, or an act of a window, a strip, a result or a call, whose act ends and leaves it there, then the act runs once; released and pressed again it runs again | P0 | ui+e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), A4 |
| PART-245 | Given Enter or Space held down on a field that opens a list, then the list opens and nothing is chosen; held on an option, it is chosen once and the list doesn't open again | P1 | ui+e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), A4 |
| PART-246 | Given a line in a guard with a button that answers `opened`, at once or later, when the line's other button is pressed at once or a second later, by mouse, touch, Enter or Space, then it acts, and nothing is said; an act of any part that answers `opened` can be pressed again at once. After done and `unknown` the line is guarded | P0 | ui+e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), A4 |
| PART-247 | Given a menu's item that answers `opened`, or has `opensWindow` and answers nothing, at once or by a promise, then Enter acts on its line at once and the mouse after half a second; with `opensWindow` and `unknown`, or without it and nothing answered, the line is guarded | P0 | ui | [ui-parts](../../design/ui-parts.md#menu), A4 |
| PART-248 | Given more strips than are shown, in a guard, when their button is pressed, then what stands on the same line acts at once | P2 | ui | [ui-parts](../../design/ui-parts.md#for-all-parts), A4 |
| PART-249 | Given what saves (`ConfirmChange`, `useSaveItself`), then its types refuse an act that answers `opened` | P2 | ui | [ui-parts](../../design/ui-parts.md#for-all-parts) |
| PART-250 | Given no internet and a checkbox, a choice or a list that records, when it is pressed, by mouse, on its words or by keyboard, or its button that empties it is, then it looks disabled, keeps its value, tells the page nothing and says why, read out at each press; also when the internet went while the list was open. When it is back it changes. One without `records` works on | P0 | ui | [ui-parts](../../design/ui-parts.md#for-all-parts), L4e |
| PART-251 | Given no internet and a text that records, when something is typed, then it stays and the page gets it, and the first letter brings why it isn't recorded, tied to the field and read out once; it goes when the internet is back. One without `records` says nothing | P0 | ui | [ui-parts](../../design/ui-parts.md#for-all-parts), L4e |
| PART-252 | Given a screen that saves itself and no internet, when something is typed, then no save is tried and the mark says that it isn't recorded; when the internet is back the newest text is saved once, and only then "saved" stands there; left before that, nothing is tried | P0 | ui | [foundation tech § Mechanisms](../../features/foundation/tech.md#mechanisms-and-their-temporary-answers), L4e |
| PART-241 | Given a menu opened again while its act runs, when the answer takes its line away, then the focus goes to what took its place | P0 | ui | [ui-parts](../../design/ui-parts.md#menu), X7, decision 9 |
| PART-260 | Given a main button with its button that changes nothing («ليس الآن»), on phone and computer, then that one stands after it, and a press on either does its own act alone | P1 | ui | [ui-parts](../../design/ui-parts.md#frame), L26 |
| PART-261 | Given a longest length on a phone or a PIN field, when it is typed or pasted with spaces, signs or Arabic digits, then only the digits count: none is lost to a space or a sign, and none past the length is taken | P1 | ui | [ui-parts](../../design/ui-parts.md#fields), P7 |
| PART-262 | Given a phone, then «المزيد» holds «مشكلة أو طلب» and «اقفل أو بدّل», each does its own act once, and neither is there when the page gives it none | P1 | ui | [ui-parts](../../design/ui-parts.md#frame), L2 |
| PART-270 | Given the whole page's example and an act in its panel whose answer never came, then the panel closes and the result says that nobody knows, with «تأكد الآن» alone; when the check says that it wasn't saved, the panel opens again with what was typed; when it was, the result becomes the done one and the panel stays closed | P0 | e2e | [ui-parts § Result message](../../design/ui-parts.md#result-message), A15, decision 6 |
| PART-271 | Given an act that wasn't done and whose result moves the lines, when the same place is pressed again, by mouse or touch on a phone, then the person who is there now isn't reached for 3 seconds; the button itself acts again at once, wherever it is | P0 | e2e | [ui-parts](../../design/ui-parts.md#button), A4 |
| PART-272 | Given the return strip, when an act takes its item away and the next person's stands there, then a second press by mouse, touch, Enter or Space doesn't do that one: for 3 seconds after a done act, for half a second after `opened` | P0 | e2e | [ui-parts](../../design/ui-parts.md), A4 |
| PART-273 | Given a button that answers `opened`, when its place is pressed again within half a second, by mouse or touch, then nothing in the panel that opened is pressed, the window that opened stays, and the next call isn't answered; after half a second what is there acts | P0 | e2e | [ui-parts](../../design/ui-parts.md#button), A4 |
| PART-274 | Given an act that is still running, when its line goes at the press or another line comes above it, then its place reaches nobody else, by mouse or touch, as long as the act runs and for 3 seconds after its answer | P0 | e2e | [ui-parts](../../design/ui-parts.md#button), A4 |
| PART-275 | Given Enter or Space held down on a switch, then it turns once; held on a button that opens a panel whose first field is a switch, the switch stays; released and pressed again it turns | P0 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), A4 |
| PART-276 | Given a button that opened a window, when a press by mouse or touch begins on its place within half a second and is let go after it, then nothing is pressed and the window stays | P1 | e2e | [ui-parts](../../design/ui-parts.md#button), A4 |
| PART-277 | Given nothing that a second press could spoil, then nothing is deaf: a switch pressed three times turns three times, and after «ليس الآن» a line elsewhere acts at once, by mouse or touch | P1 | e2e | [ui-parts](../../design/ui-parts.md#button), A4 |
| PART-278 | Given an option of a list, a search's result or the page beside an open panel, when it is pressed and its place again within half a second, by mouse or touch, then nothing that lay under it is reached; at half a second it is | P0 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), A4 |
| PART-279 | Given a switch, a checkbox, a choice or a list's option on a line in a guard, when its change takes the line away and its place is pressed again, by mouse or touch, then the next person's field doesn't change for 3 seconds, by Space for a second; where the line stays the field itself takes its next press at once | P0 | e2e | [ui-parts](../../design/ui-parts.md#button), A4 |
| PART-280 | Given a button that stays where it is while its patient changes, when it is pressed again within half a second of its answer, by mouse, touch or Enter, then after done and `unknown` nothing happens, and after half a second it acts for the next one; after `notDone` and `opened` it acts at once | P0 | e2e | [ui-parts](../../design/ui-parts.md#button), A4 |
| PART-281 | Given an item whose answer takes longer than 3 seconds, done or `notDone`, when the place where its menu stood is pressed again, by mouse or touch, then no line under it is reached as long as the act runs, nor for 3 seconds after its answer | P0 | e2e | [ui-parts](../../design/ui-parts.md#menu), A4 |
| PART-282 | Given an item that answers `notDone` on a phone and whose result moves the lines, when the patient's own menu button now stands where the menu stood, then within the half second of a double press it stays shut, and after it it opens again and its item acts; a second press where the item was reaches nothing, by mouse or touch | P0 | e2e | [ui-parts](../../design/ui-parts.md#menu), A4 |
| PART-284 | Given a return strip or a call whose act answers later, when a second press goes down on its button before the answer and is let go after it on the next person's button, however late, by mouse or touch, then nothing of the next person happens; pressed anew it acts. A press let go late on the same button counts, and the mouse held down on a menu's or a list's button and let go on an item chooses that | P0 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), A4 |
| PART-285 | Given a button that stays where it is while its patient changes, when a press on it began before the answer or within half a second after it and is let go later, however late, by mouse, touch or Space, in a guard and outside, then after done and `unknown` it doesn't count and pressed anew it acts for the next one; after `notDone` and `opened` it counts | P0 | e2e | [ui-parts](../../design/ui-parts.md#for-all-parts), A4 |
| PART-193 | Given the booking panel on a phone closed by its act, when its place is touched again within 3 seconds, then no destination opens | P0 | e2e | [ui-parts](../../design/ui-parts.md), A4 |

## List, empty block, error block

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| PART-286 | Given a list of lines, then a screen reader hears a list with its name and its number of lines; the whole list is one stop for Tab, up and down move between lines, also from a line's button except its menu's, Home and End go to the first and last, Tab goes on into the line's own buttons and then out | P0 | ui | [ui-parts](../../design/ui-parts.md), X6 |
| PART-287 | Given a line that opens something, then the name in it is the real button or link; a press on the name, anywhere else on the line, or Enter opens it once, also when it is pressed again within half a second or while what it opens is awaited; a link opens in a new tab with Ctrl | P0 | ui+e2e | [ui-parts](../../design/ui-parts.md), L14 |
| PART-288 | Given a line with a button of its own, when the button is pressed, by mouse, touch or key, then only its act runs and the line doesn't open | P0 | ui | [ui-parts](../../design/ui-parts.md) |
| PART-289 | Given a list the page put no guard round, when an act takes its line away and the place is pressed again, by mouse, touch or key, then the line that came there does nothing, for the times of the guard; after an act that only opened, another line acts at once | P0 | e2e | [ui-parts](../../design/ui-parts.md) |
| PART-290 | Given the focus on a line's button, when the act takes the line away, then the focus is on the next line; on the one before when it was the last; on the empty block or the heading when it was the only one | P0 | ui | [ui-parts](../../design/ui-parts.md), L17a |
| PART-291 | Given the focus on a line, when others come, go or change places above it, then the focus is still on the same person's line, and Enter opens that one | P0 | ui | [ui-parts](../../design/ui-parts.md), L17 |
| PART-292 | Given the line whose panel is open, then it is marked by a bar and its ground and a reader hears that it is the current one; one line at a time; closed, no line is | P1 | ui | [ui-parts](../../design/ui-parts.md), L14 |
| PART-293 | Given 320, 390, 768 and 1366 px, in Arabic and English, then on the phone a line has two rows with the number at the start and the act at the end, on the tablet and computer one row whose columns stand under each other; at 320 an age that has no room beside the name stands under it; a name of five words wraps whole and nothing goes sideways | P1 | e2e | [ui-parts](../../design/ui-parts.md), L11, L13, S13 |
| PART-294 | Given 1366×650 and 390×700, then at least 10 lines are seen on the computer and 5 on the phone | P1 | e2e | [ui-parts](../../design/ui-parts.md), L11 |
| PART-295 | Given a list with lines, none yet, still loading, failed, or loading again, then the lines; the empty block; the placeholders; the error block and never the empty one; the old lines, still usable | P0 | ui | [ui-parts](../../design/ui-parts.md), S2, S7 |
| PART-296 | Given the empty block of a first time, then one sentence and the button that starts it; for who may not start it, the sentence that says whom to ask and no button | P0 | ui | [ui-parts](../../design/ui-parts.md), S4 |
| PART-297 | Given a search that found nothing, then the block says what was searched, in its own direction inside the sentence, and offers the next step; given all is done, then one calm line without a button | P1 | ui | [ui-parts](../../design/ui-parts.md), S5, S6 |
| PART-298 | Given the error block, then its sentence is read out and «حاول مرة أخرى» asks once, however often it is pressed; it fails again: the focus stays on the button; it comes back: the focus goes to the heading above, or stays where the person moved it | P0 | ui | [ui-parts](../../design/ui-parts.md), S7 |
| PART-299 | Given a whole page that failed, then the frame stays, with what happened, one button, and no code or technical word | P1 | ui | [ui-parts](../../design/ui-parts.md), S8 |
| PART-300 | Given a switch that stays on the page while its record changes and is told whose it is (`subject`), when it is pressed twice quickly, or the first answer comes after the change, then only the first record is turned; the second shows its own state, no working mark, and turns at its own first press | P0 | ui | [ui-parts](../../design/ui-parts.md) |
| PART-301 | Given a list of more than 50, then the first 50 with «اعرض 50 أخرى» and the total; a press adds the next ones without moving those that are there, the focus goes to the first new line, which a double press doesn't open; when they don't come the focus and the lines stay, and at the last one the button is gone | P1 | ui | [ui-parts](../../design/ui-parts.md), L18 |
| PART-302 | Given only the act of a line goes with the focus on it, then the focus is on that line; given the person moved the focus while an act's answer or the next lines were awaited, then it stays where they put it, also when the line goes | P1 | ui | [ui-parts](../../design/ui-parts.md), L17a |

## Left to the page

The parts can't hold these, so no case stands for them here; the first page that meets one brings its case.

- **An answer that never comes** ends after 10 seconds with "we don't know": the page ends its own promise (S16). What the parts do with that answer: PART-186, PART-230.
- **One window, one panel at a time**, and what was typed in a panel that another replaces: the page says which one is `open`.
- **The number of missing fields** beside the main button, and the amount in its words: the page's own words. The focus on the first wrong field: PART-190.
