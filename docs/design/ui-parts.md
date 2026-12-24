# The parts of the interface

What each part of `ClinicHub.Web/src/ui` takes, is called, does by keyboard, and shows. The types are the contract: `src/ui/<part>/types.ts`; this file says what they can't. How a screen is laid out and worded: [clinic-ui](clinic-ui/SKILL.md) (rule numbers like A4 are from there). Why these libraries: [ui-library](ui-library.md).

## For all parts

- **The root.** Everything stands under one `UiRoot` (`root/UiRoot.tsx`, `look`: `nasim` unless said, `nabd`, or one of them with a clinic's own colour, `{theme, colour}`). It sets `data-clinic-ui`, `lang` and `dir`, and holds the place where windows, menus and lists are drawn. The values, styles and fonts are in force inside it and nowhere else; a page without it keeps the look it has. Day and night follow the device; `held` gives a preview one time of day and one screen, whatever the device is.
- **The classes of a new page** are made by `src/ui/ui.css`, from the names of `src/ui/theme/names.md`. It reads every file of `src`, so a new folder needs no line anywhere. The pages that are older are named one by one in `ClinicHub.Web/eslint/oldPages.js`; `src/index.css` makes the classes of these alone, and the lint fails when the two lists differ. A new page never goes into one of the old folders. In `src/app` the old files are named: any other file there is new.
- **No part knows a module, calls the API or reads the clock.** Texts and data come from the page. A part's own few words are in `i18n/locales/<language>/ui.ts`.
- **One import for each part,** by file: `import {Button} from "../../ui/button/Button.tsx"`.
- **What an act answers.** Every act of every part (`onPress`, `onLock`, `onNoReply`) is a `Press` from `types.ts`. It answers, at once or by a promise: nothing, when it is done; `"notDone"`, when it isn't and the page told the person: the button is ready at once, and its own retry is never ignored; `"unknown"`, when the answer never came (A15) and the page said so: a PressGuard keeps the place as after a done act; `"opened"`, when it did nothing and only showed something (details, a panel, a window, a menu, another list) or went to another page: the line isn't guarded, so what stands beside the button can be pressed at once. Answer it from every button and menu item that only opens or goes to another page; a menu item with `opensWindow` has it unless it answers something else. An act that also changed something is done, not opened. A button that saves (`ConfirmChange`, `useSaveItself`) can't answer it. So a page catches the errors it knows, tells the person, and returns `"notDone"`. An error it doesn't catch counts as not done and goes to `reportError`, like any uncaught error of the page: the person sees nothing of it, so it is a fault to repair.
- **`records`** marks what records something: a Button, a MainButton, a menu item, every `Act` (of a Window, a strip, a result, a call), and a field that saves by itself (SwitchField, CheckboxField, ChoiceField, SelectField, TextField). While the Frame is `offline` it looks disabled, takes the press, doesn't call `onPress` (a field: `onChange`, and it keeps its value), and says why beside it, read out at each press (L4e). A TextField isn't stopped: what is typed stays in it, `onChange` is called, and the first letter brings the sentence; with a `SavedMark` beside it the mark says it, and the field has no `records`. A button that opens or reads something doesn't have the mark, and works on. In a form whose button saves, the button has it and the fields don't.
- **An act never waits for ever** (S16). The parts wait as long as the promise does, and a window whose act works can't be left. So the page ends every promise after 10 seconds at most, with `"unknown"` and its sentence.
- **Every press goes through one place,** `root/everyPress.ts`, which listens at the root. No part goes round it and none has to know of it: a button, a menu's item, an option, a result, a link, a switch, a day, the page beside an open panel or window. A part or page acts on `onClick`, never on a pointer or mouse that goes down; the lint refuses that.
- **A held key is one press.** The repeats of Enter and Space do nothing, except in a text that is being typed.
- **Names.** The accessible name is the visible label, unless said below. Where the same button stands more than once on a page, its `name` says which: «أكمل حجز علي حسن». It contains the label. A Button and every `Act` take it.
- **Mixed text** (X13). Every text a part takes is drawn by `text/Words.tsx`, so the page gives plain strings: a Latin name, a phone number, a time, a number with a sign and «500 mg» keep their own order inside an Arabic sentence (a phone number also stays on one line), and an Arabic name inside an English one. A text with letters of both kinds has the direction of the page, whatever word it begins with; one with no Arabic letter reads from left to right. All stand at the start side. What a page draws itself (the content of a panel, a line of a list) it wraps in `Words`; in a `flex` row with an element of its own round it.
- **Values.** No part and no new page writes a colour, size, time, font or weight: they come from the names in `src/ui/theme/names.md`. The lint (`ui/values`) and `npm run check:ui` refuse anything else.
- **What the lint reads and refuses** (`eslint/uiValues.js`): the code of every new page, `.ts` too; `npm run check:ui` reads the css files. A value in a style, an icon's property or an animation is followed to the constant, the map, the sum or the spread it comes from, also into another file. No component of today's pages (`components/common` and the folders of `oldPages.js`) in a new page, though their types, lists and plain functions may be used. No other library with a look of its own (components, styles, icons, fonts): a page is made of these parts, `lucide-react` and classes. A class is written where it can be checked: in `className`, in `cx()`, in a constant or a map whose values are `cx()`, or in a property named `className` or `…ClassName`; not put together from pieces. The two new files that stand round today's pages are named in `eslint/oldLibraryUses.js`. That list and `oldPages.js` may only shrink (`tests/tools/crossings`). A library that draws nothing (dates, checks of data) is added to `LIBRARIES` in `uiValues.js`.
- **What the lint doesn't see**, so whoever writes and whoever reviews looks for it: a value a function or a hook gives back, or that is given to a component as a property of another name (`<Card gap="12px"/>`); a size, a colour's name or a number kept as data and never put in a style in a way it can follow; percentages, `fr` and `ch`; the size of a picture or a canvas; classes set by `setAttribute`; and whether the right name was chosen.
- **States** every part shows where they can happen: rest, hover, focus, pressed, working, disabled, error, read-only, empty, long text. Focus is a ring of `focus-width` in the area's ring colour. Every pressed thing is at least `target` both ways.
- **A press outside** an open menu or a SelectField's list only closes it, by mouse and by touch, also inside a window: what lies under the pointer isn't pressed. Two things differ: a SearchField's list belongs to a field someone is typing in, so the press also does what it was meant to; the DateField's month is part of the page and doesn't close by a press outside.
- **Movement** is short and never makes anyone wait. With reduced motion everything arrives at once.
- **Sizes.** Whole and without a sideways scroll from 320 px, in both directions.

## Button

`button/Button.tsx`, `IconButton.tsx`, `PressGuard.tsx`

- A `button` of `type="button"`. It never sends a form.
- **Kinds** (P1): `main`, `money`, `normal`, `quiet`, `danger`; `filled` danger only inside its window. `danger` on a page always has an icon.
- **Working.** When `onPress` returns a promise the button works until it ends: the label stays, a turning mark joins it, the width doesn't change, `aria-busy="true"`, and presses do nothing. What it answers: above, for all parts. After 3 seconds without an answer «ما زلنا نحاول. لا تضغط مرة أخرى.» stands beside the button, read out once, until the answer comes.
- **Disabled.** `disabledReason` sets `aria-disabled="true"`, never `disabled`: Tab reaches it, a press does nothing, the reason is written beside it and tied by `aria-describedby`.
- **`records`** while offline: `aria-disabled="true"`; the reason stands beside it after the first press and is tied by `aria-describedby`, until the internet is back.
- **IconButton**: an icon alone, `name` is its accessible name and its tooltip.
- **Focus.** When a pressed button goes from the page while it has the focus (its line leaves, its strip closes), the focus goes to what took its place, else to the heading of its section, else to the page's. So does an IconButton's, a BackButton's and the bar's.
- **What was pressed keeps its place.** For the half second of a double press, a press by mouse or touch on its place reaches nothing but itself: not what it opened, not the line that came there, not the next page. By a key: when what was pressed goes away, Enter and Space do nothing for that half second, unless the person has moved on by another key or a press. A field in a PressGuard keeps its place for 3 seconds, since its change may take the line away; it can itself be pressed again at once. A button or a switch whose act answers later keeps its place until the answer, and in a PressGuard for 3 seconds after `"notDone"`: what the page then says may move the lines, and the retry is a press on the button where it stands now. After a done act or `"unknown"` the pressed button itself does nothing either for half a second from the answer, by mouse, touch or key, in a guard and outside, and its place is kept that long: it may still stand there and be about the next patient. A press that began before that half second was over is ignored too, however late it is let go. After `"notDone"` and `"opened"` it takes the next press at once. The mouse frees the place by leaving it. A press that began on such a place stays ignored until it is let go. A finger that went down on one thing never presses another: when that has gone or moved away before the finger is lifted, nothing is pressed.
- **PressGuard** goes round a list whose lines hold buttons (A4). From the moment an act inside it ends, unless it answered `"notDone"` or `"opened"`, every press on the place the pressed line had is ignored for 3 seconds, or until the mouse leaves that place; on touch always 3 seconds; Enter and Space do nothing in the whole guard for 1 second, and one that was held since before the act ended does nothing there until it is released. When the pressed button goes away before its answer, Enter and Space do nothing in the guard until the answer, unless the person has moved on by a key or a press. It stops the press and nothing else: the focus and scrolling go on. A line is what carries `data-line`; for a button outside one the place is its own. The place stays where it was on the screen, like the finger, when the page is scrolled or something opens over it. A Window and a Panel guard their acts themselves (below). An act carries its own item in its `onPress`, so it can't act on the next one.

## Fields

`field/`: `TextField`, `NumberField`, `MoneyField`, `ChoiceField`, `SelectField`, `SearchField`, `SwitchField`, `CheckboxField`, `DateField`

- **For all.** The label is above and tied; `help` and `error` are tied by `aria-describedby`; an error sets `aria-invalid="true"` and has an icon. The help stays with the error. `readOnly` shows the value as text, with «—» for none; SwitchField and CheckboxField have none, nor `optional` and `onLeave`: a page that only shows such a value writes it in words. No placeholder text acts as a label.
- **Leaving a field** calls `onLeave`. When a press takes the focus away, `onLeave` waits until that press has ended: an error that comes or goes then moves the button after it was pressed, and the press counts.
- **`focusFirstWrong()`** (`field/focusFirstWrong.ts`, L27): the act that finds something wrong sets the errors, calls it, and returns `"notDone"`. The focus goes to the first field with an `error` in the window, the panel or the page of the pressed button, and the field is brought clear of what lies over the page. It takes another part of the page as an argument.
- **TextField**, **SearchField**: what is typed has the direction of its letters («Panadol (500)» from left to right in Arabic) and always stands at the start side.
- **TextField**: `phone` is `type="tel"`, `dir="ltr"`, and gives `onChange` only digits and a leading `+`, whatever was typed or pasted (Arabic digits, spaces, dashes). With `keepsLetters` a text with letters stays as it is, for a page that says what is wrong with it. `pin` hides its digits, brings the number keyboard, and accepts Arabic digits. `long` is a `textarea` that grows.
- **NumberField**: the number keyboard, no arrow buttons. It takes Arabic digits and shows 0 to 9, with a comma for thousands after leaving. Empty is `null`. The unit is beside it and part of its accessible description. Digits past `decimals` are refused («12.5» in a field of whole numbers is 12, not 125), and a minus can be typed only when `min` is below zero. A number past `min` or `max` is given as typed, never corrected in silence: the page says what is wrong.
- **MoneyField**: a number whose unit is the currency; a screen reader hears the currency's full name.
- **ChoiceField**: a `radiogroup` named by the label, one stop for Tab, arrows move and choose; in Arabic the left arrow goes on. A chosen option has a filled mark, the edge of `main` and its tint. Nothing is chosen in advance. A note is tied to its option.
- **A chosen thing in the system's own colours** (forced colours): the mark, the box, the switch and its thumb are drawn in those colours, so the chosen one is seen.
- **`onClear`**, on ChoiceField and SelectField: given, a button «امسح» stands beside the choice while something is chosen, named «امسح: المحافظة» and reached by Tab. It calls `onClear`, the page sets `null`, and the focus goes to the choice. Its place is kept, so nothing moves.
- **SelectField**: a button that opens a list (`combobox` with a `listbox`). Arrows, Home, End, typing a letter, Enter, Esc.
- **SearchField**: a `combobox`. The list opens when something is typed. ArrowDown goes to the first result, Enter chooses the marked one and nothing else (with none marked it does nothing), Esc closes the list and keeps the text. `undefined` results: «جارٍ التحميل» in the list. The number of results is read out; the rest of the page isn't hidden from a screen reader while the list is open. The page searches; the part doesn't filter. When results change, the mark stays on its item, and goes when the item is gone: it never passes to another. With nothing found, Tab or ArrowDown goes to the button in `nothingFound`. With `onSearchAgain` the search has failed: the list says so, never «لا نتائج», and offers «حاول مرة أخرى», reached the same way; the page takes it away when it searches again.
- **SwitchField**: `role="switch"` with `aria-checked`, its word beside it. When `onChange` returns a promise the switch works until it ends: it keeps the state it has, a turning mark stands beside it, and a press does nothing. The page changes `on` when the answer came. **CheckboxField**: `role="checkbox"`. In both a press on the label counts.
- **A switch that stays while its record changes** (in a panel that goes on to the next one) gets `subject`, the record's id. An act that still runs then belongs to the record it was pressed for: the next one shows its own state without the turning mark, and is turned by its own first press. Only a second press within half a second of the first, or of the answer that brought the next record, does nothing. Without `subject` the part can't tell one record from another.
- **DateField**: the near days are choices («اليوم», «غدًا», then «الخميس 24 ديسمبر»), the last is «يوم آخر», which opens the typed date and the month under them and gives `null` until a day is chosen there. Typed: day, month and year are three stops (`spinbutton`), each with its name. A day that doesn't exist (31 November) stays as it was typed, gives `null`, and is marked wrong with its sentence when the typed date is left: it never becomes another day. A year of two digits is wrong in the same way, with its own sentence. The month is a `grid`: arrows by day, Page Up and Page Down by month, Home and End in the week; the week starts on Saturday in both languages; «اليوم» is the `today` the page gives, not the device's; days outside `min` and `max` can't be chosen. When the field already has such a day the month is closed behind «اعرض الشهر». When the typed date and the month can't be fetched, the field says «لم يظهر التقويم. حاول مرة أخرى.» beside its button, read out again at each failed try. A typed day gives `null` while it is incomplete or outside `min` and `max`; outside them the part says which days can be chosen when the typed date is left. A `Day` is `YYYY-MM-DD`, a type that a plain string doesn't fit: `dayOf(text)` (`field/days.ts`) makes one, or gives `null` when the text is no real day. If something else comes at run time, the field shows it as empty and reports it by `reportError`.

## List

`list/List.tsx`, `Line.tsx`

- **List** is a `list` named by `label`, on one surface, with a line between its `Line`s. It has a PressGuard of its own: the page puts none round it. The page says what stands in its place: Placeholder while it loads the first time, EmptyBlock with none, ErrorBlock when it failed. With `busy` (it is read again) the old lines stay and can be used, a small mark turns on its upper edge, and the list has `aria-busy="true"`.
- **Line** carries `data-line`, its `id`. Give it a `key` that is the same id, or React hands one person's line, with its focus and a button still working, to another.
- **By keyboard** the list is one stop for Tab: the line that had the focus last, the first one before that. Up and down move between the lines, Home and End go to the first and the last, also from a line's button (on the button of a menu they open the menu). Tab goes on into the line's own buttons, then out of the list. A line that opens nothing takes the focus itself.
- **`open`**: the name is the real button (`onPress`) or link (`href`), and its pressed area is the whole line. A plain press on a link calls `onNavigate`; with Ctrl or the middle button, or without `onNavigate`, it is the browser's. A second press within half a second opens nothing again. Opening guards nothing, whatever it answers: another line can be pressed at once.
- **`act` and `menu`** lie over that area, so a press on them never opens the line. Their label stands on every line, so an `act` has a `name` with the line's in it; the menu names itself. On the phone the menu isn't there when the line opens something: the rarer acts are in what it opens. A line that opens nothing keeps it.
- **`isOpen`**: a bar at the start side, `surface-quiet`, and `aria-current="true"` on the name. One line at a time, which the page sees to.
- **When a line goes with the focus in it,** the focus goes to the next line, else to the one before it, else to the empty block that came in place of the list, else to the heading above. When only its act goes, to the line. When other lines come, go or change places, it stays with its own line, by its id. Whoever moved the focus meanwhile keeps it.
- **Columns.** On the tablet and the computer: `mark`, `name`, `facts`, `state`, `reason`, then the act and the menu. They stand under each other in all lines, and a column that no line uses takes no room. At most four `facts`, in the same order on every line; one that is missing is `null` and keeps its place. On the phone two rows, the name with the facts and the state with the reason, between the mark and the act. Every text wraps, none is cut.
- **`more`** (L18): under the list «اعرض 50 أخرى» (fewer when fewer are left) and «50 من 120». A press calls `onMore`; the page adds the lines at the end and changes `shown`. The lines that are there don't move, the focus goes to the first new one, and with none left the button is gone.

## Empty block and error block

`block/EmptyBlock.tsx`, `ErrorBlock.tsx`. In the place of a list or a part, under its heading.

- **EmptyBlock:** `first` (nothing was ever there), `nothingFound` (a search found nothing: the text says what was searched, `act` is the next step), `allDone` (one calm line, and no button even when `act` is given). For whoever may not start it the page gives no `act` and a sentence that says whom to ask. It can hold the focus, which comes to it when the last line of a list went.
- **ErrorBlock:** an `alert` with «لم نستطع عرض هذا الجزء.», or `text`, and «حاول مرة أخرى». `size="page"`: the whole page failed, «لم نستطع عرض هذه الصفحة.»; the Frame, the PageTop and the heading stay. Never a code. The button asks once until the answer; after `"notDone"` the sentence is read out again and the focus stays on the button. When the block goes, because the part came back, the focus goes from its button to the heading above, unless the person moved it.

### A page that is read once

`src/hooks/useLoaded.ts`: what a page that loads draws. Every such page passes its query through it, and none works `failed` out itself: a query without data calls itself waiting again as soon as it is asked again, and the error block would go from under the finger, with its button and the focus.

- `failed` stays through "try again", until the page can be drawn. A page that is opened anew begins with its Placeholder, also when the last one failed.
- `askAgain` answers `"notDone"` when it failed again, as ErrorBlock wants it.

```tsx
const {data, failed, askAgain} = useLoaded(useQuery({queryKey: ["services"], queryFn: getServices, retry: false, networkMode: "always"}));
return data ? <Services services={data}/>
    : failed ? <ErrorBlock size="page" onTryAgain={askAgain}/>
        : <Loading><Placeholder shape="row" count={4}/></Loading>;
```

### A save that may get no answer

`features/foundation/contract/useSaveOnce.ts`: every page whose "Save" goes to a command that uses `ISavedChanges` ([foundation](../features/foundation/tech.md#saving-in-pieces)).

- **While a save is unanswered, the page finds out about it before its next window opens** (`findOut`). Saved: the page reads the values, and the window, if anything is left to change, shows them as they are now. Not saved: the window opens. No answer again: no window, and the page says once more that it doesn't know.
- **The same changes again go under the same id** (`attemptOf`), so they are never saved twice; other changes get a new one. `save` answers `"saved"`, `"unknown"` or why it was refused.
- `isUnanswered`: "Save" can be pressed even when nothing differs any more, since what was typed back may have been saved.

```tsx
const {save, attemptOf, findOut, isUnanswered} = useSaveOnce({send: ({operation, changes}) => savePrice(operation, changes), keep, read: getPrice});

const ask = async () => {
    const last = isUnanswered ? await findOut() : null;
    if (last?.answer === "unknown") {
        sayUnknown();
        return "notDone";
    }
    // `keep` has put the values of now in place
    setAsking(attemptOf(changesFrom(latest())));
    return "opened";
};
```

## State mark

`mark/StateMark.tsx`. A word on its tint, `plain` with none. The word carries the meaning; the icon is hidden from screen readers.

## Count

`count/Count.tsx`. Text with its number in `weight-number`; one piece for a screen reader. The bell's badge is part of the bell.

## Menu

`menu/Menu.tsx`. A button (`aria-haspopup="menu"`) and a `menu` of `menuitem`s.

- Enter, Space, ArrowDown or a press opens it with the focus on the first item; arrows move and go round; Home and End; Esc closes and returns to the button; Tab closes and goes on. An item closes the menu. When its act takes the menu's button away, at once or after an answer, the focus goes to what took its place, else to the section's heading.
- **Guarded like a button of its line:** in a PressGuard, a Panel or a Window an item's act guards the line of the menu's button (its own place outside a line) and the keys, as a Button there does. Where the menu stood, a second press by mouse or touch reaches nothing under it, on any page, until the act has answered and for 3 seconds after, also after `"notDone"`, or until the mouse leaves that place; after `"opened"` only for the half second of a double press. A menu opened there again takes its presses, and so does its own button when the lines have moved it there. One opening does one act.
- An item whose act still runs has the turning mark and `aria-busy`, and does nothing; so has the menu's button.
- An item that `records`, while offline, keeps the menu open and says why under its words.
- A line's menu is for the computer. On the phone the line shows its one act, and the rarer ones are in its panel (A2).
- `opensWindow` adds «…». The dangerous item is drawn last after a separator, wherever it is in `items`.
- `lang` is the language of an item's words when it isn't the page's: «English» in an Arabic menu has `en`.
- With `of` the button is «⋯», named «خيارات أكثر: علي حسن».
- It is whole on the screen, whichever side its button is on.

## Tooltip

`tooltip/Tooltip.tsx`. On hover after a moment and on keyboard focus; Esc hides it. It repeats the name of an icon button, so it is hidden from screen readers.

## Window

`window/Window.tsx`. A modal `dialog` named by its title.

- The focus goes to the title, without a ring; with `forGood` to the button that changes nothing. Tab stays inside. Closed, it returns to what opened it, or to the page's heading when that is gone.
- Esc, the close button, the leaving button and a press outside call `onClose`; a press outside does nothing while `typed`.
- **Enter does the act when the focus is on its button, and in the PIN field.** In any other field it does nothing.
- The act works like a Button (promise, working). While it works nothing closes the window. The page closes it when the answer came.
- After an act that closes it, a second press on the place of its button, or Enter, does nothing, for the times of PressGuard; the keys in the whole page. Not when the person closes it, nor after `"notDone"` or `"opened"`.
- `error` says why the act wasn't done, or that nobody knows, above the buttons and read out when it comes: the page's own result lies under the shade. The window stays open; the page takes the sentence away at the next press.
- `forGood` writes «لا يمكن الرجوع.» alone above the buttons.
- The act first at the start side, then the leaving button. On the phone a sheet from the bottom; a tall body scrolls, the title and the buttons stay.
- Never a window over a window.

## Panel

`panel/Panel.tsx`. A `complementary` region named by its title. A page puts it anywhere in itself: the Frame draws it in its place, so nothing done to the page behind touches it, and it leaves with the page. One at a time; on the computer the page beside it goes on working, so it isn't modal and Tab leaves it.

- With `hasFields` the focus goes to the first field, else to the title without a ring. Closed: back to what opened it.
- `subject` is the id of who or what it is about. Another one while it is open: the panel starts at its top, the focus goes in as when it opened, and closing returns to what opened this one; when a button in the panel itself went on to it, to what opened the panel. What is inside is new: a half typed date or a button still working for one person never passes to the next. What must stay is kept by the page.
- Esc closes it, unless something over it (a list, a menu, a window) is open: that closes first.
- Computer: `width-panel`, at the end side, under the bar; the page narrows (Frame). Tablet: over the page's end side, and the page waits: nothing on it takes a press, the focus or a screen reader, except its result; a press on it calls `onClose`, like the close button. Phone: everything under the top bar, with a back button named «رجوع» in place of the close button.
- On the phone the sentence of being offline stands at its top, as the page's own is behind it.
- An act in it that closes it, or goes on to another `subject`, is guarded like a Window's.
- `buttons` stay at the bottom, above the on-screen keyboard. `returnTo` is the first button in it.
- What lies over its top (a call, a result) moves nothing in it, but its back button, when it has the focus by keyboard, is scrolled clear of it.
- Closing never asks. Keeping what was typed is the page's.

## Strips

`strip/Strip.tsx`, `Strips.tsx`, `ReturnStrip.tsx`, `OfflineStrip.tsx`

- **Strip**: one sentence and its button, which is never cut; the sentence wraps on the phone.
- **Strips**: several in one strip. The computer shows `most`, the phone one, the rest are a button with their number in words. Nothing when `items` is empty. It has a PressGuard of its own, and the page puts none round it: after an act the next one, which takes the place of the first, isn't pressed by a second press.
- **ReturnStrip** (L4c): Strips in the Frame's place for them, from anywhere in a page: under the bar on the computer, above the bottom bar or the main button on the phone and the tablet. Nothing when `items` is empty.
- **OfflineStrip**: across the page under the bar, with its icon, `role="status"`. The Frame draws it from `offline`; a page never does.

## Result message

`result/ResultMessage.tsx`. One place on a page (PageTop puts it there).

- The live region is there from the first load, empty. A new `id` is read out: the sentence only. `failed` is an alert.
- A check, a cross or a question mark, then the number, the sentence, the way back, at most two next steps, the close button. On the phone the buttons have a row of their own under the sentence, the close button at its end; Tab goes in the same order.
- `unknown` says neither done nor failed; its act is «تأكد الآن». A failed one's is «حاول مرة أخرى»: nothing was done, so there is nothing to take back. When the answer of an act in a panel never came, close the panel and give the page this result: «تأكد الآن» stands there alone, not in the panel too. The page keeps what was typed until it is known: when the check says it was done, the result becomes the done one; when it says it wasn't, the panel opens again with what was typed. The message stays until the page gives another result: also after the part was removed and shown again, since the page holds it.
- The sentence is the page's, already in words: after a change of language it stays in the one it was written in, until the next result.
- **It never leaves by itself.** The page replaces it with the next act's result. The focus never goes to it by itself. When the pressed button goes with its result, the focus stays on the message, on none of its buttons.

## The doctor's call

`call/DoctorCall.tsx`, `CalledLine.tsx`

- «مطلوب الآن», the number, the name, the doctor, then the two buttons. Read out once for each `id`, politely.
- It takes no focus and moves nothing: the Frame keeps the page where it was, also when it comes and goes.
- It guards its place like a line in a PressGuard: after an act the next call, or what comes back in the bar, isn't pressed by a second press.
- It stays in the page with `call: null`, so that the next call is read out.
- It breathes 4 times, then stays lit. With reduced motion it is lit at once.
- `more` shows «+1». Its ring is `on-call`.
- **CalledLine** goes round the person's line: an edge in the call's colour while `called`; it changes no size.

## Placeholder

`placeholder/Placeholder.tsx`, `Loading.tsx`

- Quiet blocks in the shape and size of what comes, hidden from screen readers.
- **Loading** shows nothing for 300 ms, then its placeholders, and after 2 seconds «جارٍ التحميل», which is read out. After 10 seconds it calls `onTooLong` once.

## Frame

`frame/Frame.tsx`, `MainButton.tsx`, `Bell.tsx`, `BackButton.tsx`, `PageTop.tsx`, `BarSearch.tsx`

- **One Frame, in the shell, round every page.** No page builds one. The shell gives it the bar's things (the destinations, the search, the bell, the call, the person) and `offline`; its content is the open page. A page draws its PageTop and its content, and puts its Panel, MainButton and ReturnStrip anywhere in itself: they appear in the Frame's places and leave with the page. A part that stands outside a Frame is drawn where it is.
- **Order in the page and for Tab:** «اذهب إلى المحتوى», the bar (`banner`), the destinations (`navigation`, named «القائمة الرئيسية»), the page (`main`), the panel, the phone's bottom bar.
- **Computer:** the letter or logo, the clinic's name, the destinations in words, the search, «مشكلة أو طلب», the bell, the person, «اقفل أو بدّل». The destinations stand in one row. What gives way first is the search, which becomes an icon; then «مشكلة أو طلب» and «اقفل أو بدّل» become icons too, with a tooltip and the same accessible name. The destinations and the person stay words; only when all this isn't enough do they wrap. While a call is there these buttons don't go back to words.
- **Phone and tablet:** the top bar has the letter, the name, the search as an icon, the bell. The bottom bar has 4 destinations at most and «المزيد», whose menu holds the rest. A MainButton takes the bottom bar's place, and so does an open panel. The bottom bar hides while the on-screen keyboard is open.
- A destination without `href` has no page yet: plain text, not pressed and no stop for Tab.
- **The person:** with `account` the name is a button that opens a menu of these items; the phone has them in «المزيد» under the name. «مشكلة أو طلب» and «اقفل أو بدّل» are there only with `onReport` and `onLock`.
- **`ownLook`:** the open page brings its own width, sides and look, and gets the whole room under the bar (today's pages).
- **Under the strip of a trial copy:** what is stuck to the top or as tall as the screen (the bar, what lies under it, Panel, Window) starts below `--trial-strip-height` (`root/screenTop.ts`); without that strip nothing changes.
- **`--frame-end-height`:** while a Frame is there, how much of the screen's end its own things take: the bottom bar or the main button at its real height, the return strip, the on-screen keyboard. 0 on the computer. What lies over the page from outside the Frame (a message) stands above `var(--frame-end-height, 0px)`.
- Destinations are links with an address; the open one has `aria-current="page"`. A plain press calls `onNavigate`; with Ctrl or the middle button it is the browser's.
- **The call:** computer: in the bar, in place of «مشكلة أو طلب», the bell and the person; with no room beside the destinations it lies under the bar at its end, and Tab reaches it after what stands in the bar. Phone: it takes the top bar's place except the search, and one row under it; the page gets the same room at its top and is scrolled by the same amount, so nothing on the screen moves. A call that is there when the page opens covers nothing: the page starts below it, also when the call grows as its font arrives. Whoever connects the calls gives `call="loading"` until the first answer is there, so that a call which comes with that answer counts as there when the page opened, too. What it replaces is hidden from the keyboard.
- **MainButton:** the main button of a page for one piece of work, a Button of kind `main` or `money`. On the phone and the tablet it stays at the bottom as wide as the screen; on the computer it stands at the end of the page, at the start side, as wide as its words. `leave` is the button after it that changes nothing (L26). `width="form"` under a page as wide as a form, so that it starts where the form does. `problems`: how many fields were wrong when it was pressed (L27), said in its line («حقلان يحتاجان تصحيحًا») and read out when it comes; the page counts again as they are put right.
- **Offline:** `offline` is the sentence of the strip under the bar, which stays while scrolling. The return strip may stand at the same time, each in its own place.
- **Bell:** named with its count («التنبيهات: 3 تنتظر ردًا»). A badge over its outer upper corner (on the left in Arabic), none at zero, «99+» above 99.
- **BackButton:** a link with the arrow of its direction, named by its word.
- **PageTop:** the title is the page's `h1`; with `back` in its place there is none, and the page draws its own heading. With a `result` the title and the facts are hidden from sight, keyboard and screen reader, the actions stay, and the result stands under the bar when the row is scrolled away. Where the row has no room for a sentence and its buttons beside the actions, it lies under the row. A PageTop stands directly in the Frame, not in a box of its own: a page returns a fragment. Its result stays as long as what holds it.
- **BarSearch:** a SearchField in the bar, its label hidden from sight and shown in the empty field: what can be searched for (P6).

## The clinic's mark

`logo/MarkAndName.tsx`: the logo or the letter, and the clinic's name, which is always there. The Frame's bar (`frame/ClinicMark.tsx`) and the preview of a look draw the same one. The logo and the letter are hidden from a screen reader: the name says it.

- **Letter:** black or white, the clearer one, on the clinic's exact colour (`brand`), in a square with the edge `on-bar-soft`.
- **Logo:** whole and in its own proportion, as high as the letter's inside, at most 3 heights wide on the computer and the tablet, 2 on the phone. A wider one shrinks whole. `logo-width` is that and the plate's own room at the sides.
- **The plate** is as wide as the logo needs and stands beside the name. It is white day and night. A logo with a see-through ground of which less than a fifth can be seen on white gets the dark plate. The browser decides it when the picture has loaded (`logo/plate.ts`).
- **The place has one size** for every logo, `logo-width`, so nothing beside it moves: empty while `url` is null or the picture loads. What the plate doesn't fill is empty bar at the outer side. When the logo `failed` or is no picture, the letter stands beside the name. A clinic without a logo keeps no place.

## The preview of a look

`features/foundation/look/LookPreview.tsx`, not a part of `src/ui`: it takes a look and a clinic's name and logo. The sentence about the colour, three choices (day or night, computer or phone, the language), and under them a small drawing of its own, not a Frame: the bar with the mark in its real size, a day list with an alert, a call, a paid and an owed one, and the main button beside a dangerous one. The drawing is `inert`.

## Decisions a part leaves to the page

| [Decision](clinic-ui/reference/build-decisions.md) | How the parts allow it |
|---|---|
| 2. An act carries its person | `onPress` closes over the item; PressGuard stops the press, and never redirects it |
| 5. "We don't know" stays | `Result.kind = "unknown"`, held by the page |
| 6. What was typed stays | every field's value is the page's; `onClose` only says that the person leaves |
| 11. A change from outside never moves the line in use | lines are the page's; no part sorts or scrolls them |

## Rules no part carries

A page doesn't make a part of its own: it is added to `src/ui` first, with its types, its section here and its scenes in the gallery.

The page keeps these itself:

| Rule | |
|---|---|
| [L17](clinic-ui/reference/pages.md) | A list that changes by itself doesn't move under the pointer. The List keeps the focus only |
| [L18](clinic-ui/reference/pages.md) | Which 50 lines come first, and a search when there can be more than 30 |
| [L8](clinic-ui/reference/pages.md) | The browser's Back closes the open panel or window first, and returns to the same scroll, search and line |
| [L28](clinic-ui/reference/pages.md) | A line of settings: the name, the value in words, «غيّر» |
| [P15](clinic-ui/reference/parts.md) | An alert about a patient, whole, on `danger-soft` |
| [S16](clinic-ui/reference/states.md) | A promise ends after 10 seconds (above) |
| `h1` | PageTop draws it from `title`, and the page has no other. With `back` PageTop draws none: the page draws its own heading |

## The gallery

`e2e/harness/ui`, outside the app's build. `npm run gallery` opens it alone at `http://localhost:5811/__harness/ui/`; the browser tests find it at `/__harness/ui/index.html`.

| In the address | |
|---|---|
| `part` | one of `button`, `field`, `list`, `block`, `mark`, `count`, `menu`, `tooltip`, `window`, `panel`, `strip`, `result`, `call`, `placeholder`, `frame`, `page`, `booking`, `look` (the clinic's mark and the preview); none: a list of links to them |
| `example` | the title of one example: it stands alone, without its section and heading. The Frame's examples fill the page, so they are opened this way |
| `lang` | `ar` unless said, or `en` |
| `look` | `nasim` unless said, or `nabd` |
| `colour` | a clinic's own colour, six digits without the sign: `1565C0` |
| `answer` | what a promise does: `ok` unless said, `fail` (answers `"notDone"`), `unknown`, `error` (fails as nobody expected), `never` |
| `check` | what «تأكد الآن» finds out on the whole page: it was done, or `not` |
| `wait` | how long an answer takes, in milliseconds: 600 unless said |

Every example is a `section` named by its `h2`: the name of its state in English, the same in both languages (`Working`, `Disabled`, `Long text`). What was pressed is added, one line each, to the element with `data-testid="log"`. `booking` is the booking panel in a Frame: search, choices, date, price and the main button. `page` is the example below.

**A new page gets its own:** a folder `e2e/harness/<feature>` with `index.html`, `main.tsx` and `vite.config.ts`, and its line in `build:harness` (`package.json`), as `e2e/harness/foundation` has: a `UiRoot`, the page with made-up data, and its state chosen in the address (`?page=…&state=…&lang=…`), so that every state can be opened, looked at and tested without the server.

## A whole page

A list, its panel, the strip and the main button. In the gallery: `e2e/harness/ui/examples/page.tsx`, with its shell.

```tsx
export const StaffPage = () => {
    const {t} = useTranslation();
    const {staff, stopAccess, checkAccess} = useStaff();
    const [open, setOpen] = useState<string | null>(null);
    const [result, setResult] = useState<Result | null>(null);
    const [reasons, setReasons] = useState<Record<string, string>>({}); // what was typed, until it is known that it was saved
    const person = staff.find(({id}) => id === open);

    const say = (id: string, kind: Result["kind"], act?: Result["act"]) => {
        setResult({id: crypto.randomUUID(), kind, text: t(`staff.stop.${kind}`), act});
        if (kind === "done") setReasons(was => ({...was, [id]: ""}));
    };
    const checkNow = async (id: string) => {
        const answer = await checkAccess(id); // "done", "failed", or "unknown" once more
        say(id, answer, answer === "unknown" ? {onPress: () => checkNow(id)} : undefined);
        if (answer === "failed") setOpen(id); // again, with what was typed
    };
    const stop = async (id: string) => {
        const answer = await stopAccess(id, reasons[id]); // "done", "failed" or "unknown"; an error it doesn't know passes through
        say(id, answer, answer === "unknown" ? {onPress: () => checkNow(id)} : undefined); // named «تأكد الآن»
        if (answer === "failed") return "notDone"; // the button stays, to try again
        setOpen(null); // after "unknown" too: only the check is left to press
        if (answer === "unknown") return "unknown";
    };

    return (
        <>
            <PageTop title={t("staff.title")} result={{result, onClose: () => setResult(null)}}/>
            <StaffList staff={staff} onOpen={setOpen}/>
            <Panel open={person !== undefined} onClose={() => setOpen(null)} subject={person?.id ?? ""} title={person?.name ?? ""}
                   buttons={person && <Button kind="danger" records onPress={() => stop(person.id)}>{t("staff.stopAccess", person)}</Button>}>
                {person && <StaffDetails person={person} reason={reasons[person.id] ?? ""} onReason={reason => setReasons(was => ({...was, [person.id]: reason}))}/>}
            </Panel>
            <ReturnStrip items={leftOpen} rest={count => t("staff.moreLeft", {count})} onOpenRest={openLeft}/>
            <MainButton onPress={openNew}>{t("staff.add")}</MainButton>
        </>
    );
};
```
