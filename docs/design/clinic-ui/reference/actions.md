# Actions: frequent, dangerous, undone

Each rule has a number, so a review can point to it.

## Frequent actions

**A1. Sort actions by frequency before placing them.**

| How often | Presses from the resting page | Where |
|---|---|---|
| For each patient | 1 | on the patient's line or at the top of the record, always visible |
| Several times a day | 2 at most | on the page, or in the opened line |
| Weekly or less | 3 at most | «خيارات أكثر» of the page or line |
| Rare and dangerous | 2 or more, on purpose | at the end of the page (A9) |

A press is one click, tap or key. Typing isn't counted, but a needless field is.

**A2. A line has one action at most, always in the same place at its end.** It holds the next step for this state and for this person, or nothing:
- booked: «وصل» · next to go in: «أدخل علي» · with the doctor: «أنهِ» · done and something is left: «احجز المتابعة».
- Someone who waits and isn't next has none. *Why: «أدخل» on twenty lines sends in the wrong person.* Who has to act on any of them (the doctor starting a visit, the assistant preparing) sees their own button there, because the feature's document says so.
- One press may do two things that always happen together, if its label names both: «أنهِ مريم وأدخل علي». «تراجع» takes back both.

Everything else is in the line's panel, and on the computer also behind a quiet «⋯» at the very end of the line (accessible name «خيارات أكثر: علي حسن»). On the phone only in the panel. **The panel holds everything its line has, the next step included,** and so does a search result: wherever a person appears, their next step is there. *Why: five buttons on each of twenty lines is a wall; the right one is found by reading.*

**A3. The action's place never changes** between lines, states, themes or after a press. A press never puts a button with another meaning under the pointer. *Why: people press by habit; the second press of a double press must not hit something else.*

**A4. A second press does nothing, whatever is under it by then.** From the press until the answer the button shows it is working and ignores presses. After success its place stays empty for 3 seconds, or until the pointer leaves the line; only then may the next step appear there. On touch always 3 seconds. **During that time the whole place under the pointer ignores presses:** the line that moved there, its number, and anything that opened there. By keyboard, Enter and Space do nothing for 1 second after the answer, and the focus never goes by itself to «تراجع» or to the opposite act. The request carries the item it was meant for, so it can never act on the next patient.

**A5. Fill in what the system knows.** The amount owed is already in the field, the date is today. But never preselect an answer that would be wrong unnoticed: a visit type, a method of payment. Leave these empty and visible. Two exceptions: there is only one possible answer, or the system knows the reason and writes it beside the choice («إعادة: آخر كشف من 8 أيام»).

**A6. Interruption is normal.** From any panel, on every size, the search in the bar starts work for someone else; finishing or leaving that returns to the panel that was open before, and its first button says so: «ارجع إلى نعمة». Leaving a half-done thing takes one press and no question when what was typed is kept. What was left waits in the return strip (L4c) with one button that opens it. Coming back finds the same place, the same scroll and the same text. Nothing is recorded by leaving.

**A7. No hidden actions.** Nothing appears only on hover, by swipe, by right click or by drag. These may exist as a second way.

## Danger, confirmation and undo

**A8. Find the level. The feature's document may set it; if it doesn't, take the first row that is true, reading from the top.**

| Level | It is true when | What happens |
|---|---|---|
| **4. The document asks for the PIN** | the feature's document says «أكّد بالرقم السري» | The window of level 2 or 3 with the PIN as a step inside it. Never add a PIN on your own |
| **3. Can't be taken back** | something is deleted or erased for good | A window (A10) with the long form: name, everything that goes, as counted lines, then «لا يمكن الرجوع». Danger button. |
| **2. It changes how others work, or ends something** | a setting, stopping or turning on, cancelling a booking, publishing, anything sent outside the clinic | A window (A10): what was and what it becomes, who is affected in numbers, when it starts. After it, a result line with the way back |
| **1. A step of today's work that one press takes back**, even if a colleague sees it | marking arrived, sending in, stepping out, leaving before being seen, answering or cancelling a call | Done at once, no question. Result line with «تراجع» (A11) |
| **0. Changes nothing** | open, search, filter, sort | Just happens |

*Why: a question before every small thing teaches people to press yes without reading, and then the one that matters is pressed too.*

**Money** is its own case, and only where the clinic records it in the program. The first press opens the person's panel with the amount already filled in. The second records it: one button for each method, each carrying the amount: «حصّل 150 ج نقدًا», «حصّل 150 ج تحويلًا». Changing the amount changes both labels. No window, and no method chosen in advance. Credit is used first and said so: «له رصيد 300 ج، يغطي الكشف». Money has no undo: «صحّح الدفع» in the panel keeps both in the record.

- Right: «وصل» on a line acts at once; the result line says «وصل علي حسن · رقم 7» and offers «تراجع».
- Wrong: «هل أنت متأكد أن المريض وصل؟»
- Wrong: a price change that is saved on leaving the field, with a small "saved".

**A9. Danger has its own place.** The act that ends or restores the use of the page's whole subject (stop access, turn on, delete an account never used) stands in one place on every such page: alone in the last row of the block that says who or what this is (L27a), drawn as the danger-outline button (parts, P1). Turning on takes the same place as a normal button. Never beside the main button, never a button on a line. **In a menu** (when the feature's document puts it there): last, after a separator, in `danger-ink` with its icon, no box. A press there only opens the window. An act on one item (this alert, this booking) is last inside that item's panel or edit window. A place set by the feature's document wins.

This place is visible without scrolling on the phone, so an urgent stop needs no other.

**A10. The window that confirms** answers in this order:
1. Title: the act and the thing's own name: «إيقاف دخول منى إلى «عيادة النور»؟»
2. What happens, now and to whom, with this clinic's numbers. A change of value shows both: «من 300 إلى 350 ج».
3. What stays: «كل ما سُجّل باسم منى يبقى.» **And what is open on it at this moment**, as lines, in every window that stops, deletes or replaces: «عند الدكتور الآن · لها زيارة مفتوحة», «وردية مفتوحة فيها 1,200 ج», and what happens to each. **Then whether it comes back,** in every window: «يمكن تشغيله مرة أخرى», «يمكن الرجوع حتى نهاية اليوم», «لا يمكن الرجوع».
4. When it starts, if there is a choice. "Now" is chosen.
5. Two buttons: the act by its name, then the one that changes nothing. That one is «ليس الآن», or names its result when that is clearer: «اتركها», «أبقِ 350». No third, except the ones the feature's document names.

If the document's text leaves out one of these safety lines (what goes, that it can't be taken back), add it and report it as a gap.

Level 3 also: each thing that goes is its own line, «لا يمكن الرجوع» stands alone above the buttons, focus starts on «ليس الآن», and pressing Enter without moving does nothing harmful. Level 2 starts focus on the window's title (no ring, L33). The act's button is danger when it stops, cancels or deletes, otherwise main. **Enter does the act only when the focus is on its button:** in a field it doesn't, and in a search field it only searches. The PIN is asked in the same window, under the sentence, never in a second one; Enter in the PIN does the act.
If the numbers aren't there yet: «نحسب من سيتأثر…», and the act waits for them. Exception: an urgent stop never waits.

**A11. The way back** is in the result line (P16), beside the changed value in settings, and under the name in a visit; never where the action was. It says what happened, and is a button with words: «انتهى كشف مريم، وعلي عند الدكتور [تراجع]», «السعر الآن 350 ج. [أرجع القيمة السابقة: 300 ج]». It stays until the next act on the page, and never less than 10 seconds, unless the next act makes it impossible (the next visit started). **One press, one way back:** it undoes everything that press did. Only the latest act shows it. An older one is taken back until the day ends from the panel of every person it touched (the one who left and the one who went in), with the same words and the same whole effect, and the sentence says what will change if others moved since. *Why: a message that vanishes in four seconds is no way back for someone on the phone.*

**A12. Used things are stopped, not deleted.** «احذف» appears only on something never used. Only one of the two is shown. Where old records could carry the thing (a diagnosis in the clinic's list), it is only ever stopped.

**A13. If an act can't be done, say it before the press.** Known reason (last owner of the clinic, a booking tomorrow): the button's place holds the reason and the way out as a sentence with its own button. Not a failing press, not a grey button.

## Saving

**A14. Two ways only, and each thing on a page clearly uses one.**
- Long writing (visit, prescription, drafts) saves itself. One mark at the top says one of three: «يُحفظ الآن…», «محفوظ 8:42 م», «لم يُحفظ بعد».
- A page of long writing may also hold acts that reach other people or cost money (add a service, finish the visit). Those are pressed, and the mark speaks only of the writing.
- Everything else is saved by a press on a button that names it. It does nothing while nothing has changed, and says so: «لم يتغير شيء».

**A15. Three endings, three different looks and sentences.** Done (word, check, time). Not done: «لم يُحفظ. حاول مرة أخرى.» with the button in the same place. Don't know: «لا نعرف هل حُفظ السعر. تأكد قبل أن تكرر. [تأكد الآن]». Never turn "don't know" into "failed": the person would do it twice. It stays "don't know" everywhere (in the page, the strip, the reopened window) until it is checked, and its only main button is «تأكد الآن». After 3 seconds of waiting say so: «ما زلنا نحاول. لا تضغط مرة أخرى.»

**A16. Someone else changed it meanwhile:** say who and when, show the two values side by side, and put the value on each button: «أبقِ 350 (تعديل سارة)», «احفظ 320 (تعديلي)».
