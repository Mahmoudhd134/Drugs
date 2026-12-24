# Parts: controls, lines, marks, windows

Every part has these states where they can happen: rest, hover, focus, pressed, working, disabled, error, read-only, empty, long text. Build them all. Colours are names: `main` means `var(--main)`.

## Buttons

**P1. Five kinds, no others.**

| Kind | Look | For | How many |
|---|---|---|---|
| Main | filled `main`, text `on-main` | the next step. In a list people are served from it is the next person's «أدخل علي», and the page's own button («حجز جديد») is normal | one visible in the page (one for each doctor's group); a window or panel has its own |
| Money | filled `paid` | only the press that records money, inside its panel | takes the place of the main one there, one for each method |
| Normal | `surface`, edge `main-edge`, text `main-ink` | everything else that acts | on a line: this kind, `control-line` high |
| Quiet | no fill or edge, text `main-ink` | «ليس الآن», «خيارات أكثر», «اعرض الكل» | |
| Danger | on a page: `surface`, edge `danger-edge`, text `danger-ink`, always with an icon, so it differs without its colour. Inside its window: filled `danger` | A9 and A10 | one |

The button that completes an act is `main` on every page, whoever the act is for: a booking for a caller has the caller's tint in the panel's heading (`caller-soft`), not in its button. The filled danger button exists only inside the window that explains it, once: if the act has kinds, the kind is chosen first, each with its result in words («سنبلغ المريض»), then the one button. A page with nothing to do next (settings at rest) has no filled button. A button's words break before the second verb, never inside a name: «أنهِ مريم / وأدخل علي».

**P2. Size.** `control` high, `control-line` on a line, `control-big` for the main button of a window or phone page. Never smaller than `target` in either direction. At least `space-2` between two buttons, `space-3` if their results differ a lot. A small-looking control gets its size from padding.

**P3. The label is a verb and its object,** the same words as in the window it opens and the line that reports it: «أوقف الدخول الآن» gives «توقف دخول منى 8:00 م». It wraps to two lines before it is cut. On a line it may be the verb alone («وصل»), since the line names its object.

**P4. States.** Hover: `main-hover`, or `main-soft` for normal and quiet. Pressed: `main-press` and a very small shrink. Working: the label stays, a small turning mark joins it, the width doesn't change. Disabled: only for "nothing has changed yet" and "waiting for the numbers", filled `sunk` with `ink-soft` text and no edge, with the reason written beside it. In markup `aria-disabled`, never `disabled`, so that it can be reached and its reason read. In all other cases see A13.

**P5. Icons** come from one set (Lucide) in one line weight, `icon` in size, always with a word beside them. Without a word only: back, close, search, the bell, and «⋯» on a line of a list; these carry an accessible name. Never decoration, never emoji.

## Fields

**P6.** Label above in `weight-label`, `space-2` from the field. Help under the label, before the field, in `ink-soft`. Field `control` high with edge `edge` (it must be seen as a place to write). Error under the field: icon, sentence, `danger-ink`, edge `danger`. The help stays when the error shows. No text inside an empty field that acts as its label, except in the bar's search, which also has an accessible name.

**P7. The field fits the answer:** an age, a price or a PIN is `width-field-short`, a name is as wide as the form. Numbers bring the number keyboard and no up/down arrows. Accept what people type: Arabic digits, spaces, dashes and +20 in a phone number are cleaned, not refused.

**P8. Choosing.**

| Options | Use |
|---|---|
| 2 to 5 | all visible: choices side by side, or one under another if they are sentences |
| 6 to 15 | a list that opens |
| more, or people's names | a search field with results |
| on or off, works at once and is easy to take back; or the feature's document explains it as «مفتوح» and «مقفول» | switch |
| yes or no inside a form | checkbox |

A chosen option has a check or filled mark, edge `main`, and `main-soft-strong`, not colour alone. A patient in results always has the name, age and what tells them apart.

**P9. Money** is a field with its unit beside it. The unit is not typed. The sum it leads to is written on the button.

**P10. Dates:** the near ones as buttons («اليوم»، «الخميس 24 ديسمبر»), then another day from a calendar that can also be typed; never the browser's bare «mm/dd/yyyy».

## Lines, marks and messages

**P11. State mark:** a word on its soft tint (`paid-soft` with `paid-ink`) with radius `radius-mark`. The same word everywhere for the same state. A state that needs nobody is plain text in `ink-soft`, no tint. A state that matters but has no meaning colour («متوقف», «لا دخول بعد») is `ink` on `sunk` with an icon. *Why: if every line has a coloured mark, none stands out.*

**P12. Money** is written plainly in a panel, a record or a setting: «300 ج», the total only when there is more than one item, «يُحدد في الزيارة» when there is no price yet. Never on a list others can see (L4d). Where the clinic doesn't collect in the program, the words «دُفع» and «عليه» appear nowhere. Where it does: «عليه 150 ج» in `owed-soft` with `owed-ink`, «دُفع 300 ج» plain with a check, and never ask for money the credit covers.

**P13. The doctor's call** is the only strong colour that fills an area: the call in the bar (L4b) and the person's line. The call in the bar is filled: `call` with `on-call` text, edge `call-edge`, buttons `surface` with `ink` and edge `call-edge`. The person's line is the lighter of the two: an edge `call-line` round it (the call's edge by day, its colour at night, so that it is seen on both) and its number tile filled with `call`; the rest of the line stays as it was. It arrives in `time-move`, breathes softly (opacity, one breath `time-breathe`) 4 times, then stays lit and still until answered. The line's own button and the call's are the same act with the same words.

**P14. Number tile:** the number people call out sits in a square, `tile` in size, in `text-section` and `weight-number`. Filled `main` for the person inside, `main-soft-strong` for the next, no fill for the rest. The line of the person inside has `main-soft` behind it. The number is itself a button if pressing it answers «كم أمامي؟».

**P15. An alert about a patient:** icon, the word «تنبيه مهم», then the whole text, on `danger-soft` in `danger-ink`. Never cut, never folded, never only a count, except in the strip of L20.

**P16. Result line** (A11): one part and one place on every page: the L4 row, in place of the title, facts and day buttons, or beside the back button. What it replaces is hidden from sight, keyboard and screen reader until it leaves; the page's own button at the end side stays. On the phone it may take two rows and lie over the strip. **It is always on the screen:** if the row is scrolled away it stands under the bar all the same, and when a panel fills the phone it stands at the top of the panel. `surface`, `shadow-raised`, `radius-control`; in this order: check or cross, the sentence, «تراجع» as a normal button (or the act that brings it back; then the page's own button for the same act is not repeated in the message), at most two next steps as quiet buttons, a close button. After an arrival the number comes first, in `text-name`. A lasting state («متوقف», «ينتظر 1 يناير») is written in the page itself, not only here.

**P17. A count** beside a word is part of the text and says what it counts: «أبلغ 3 مرضى», «بقي لها خطوتان». Only the bell has a badge: at the outer upper corner of its icon, over at most a quarter of it, in both directions; and only for what waits for a reply. No badge at zero.

**P18. Tooltip:** only to repeat the name of an icon button. Nothing needed is inside it.

**P19. Panel and window** (L7, L33) use `surface`, `radius-sheet`, `shadow-panel` or `shadow-dialog`. Behind a window `scrim`; behind a panel nothing. The heading is in `text-section`, with the close button at the end side. A panel's own button row stays at its bottom while the rest scrolls.

**P20. Placeholder while loading:** quiet blocks of `sunk` in the shape and size of what comes, so nothing moves when it arrives.

**P21. Menu:** opens fully inside the screen, whichever side its button is on. `surface`, `radius-inner`, `shadow-panel`. The focus goes to its first item, arrows move and wrap, Esc closes and returns to its button, Tab closes it and goes on. An act with a window ends in «…». The dangerous one as in A9.

**P22. «غيّر» and «أضفه»** beside a value are quiet buttons at the end of their line, everywhere the same: `main-ink`, `weight-label`, no underline, no edge.

**P23. Search results** show for each person the name, age and what tells them apart, and the next step. ArrowDown in the field goes to the first. Nothing found: digits that were typed go to the new patient's phone, letters to the name.

**P24. A sentence said aloud** («أمامك 3 مرضى، تقريبًا 35 دقيقة.») opens under its line in `text-section`, and closes with the next press.
