# Access: keyboard, screen reader, right to left

Level AA of WCAG 2.2 is the floor in every theme, day and night.

## Seeing and pressing

**X1. Contrast:** text 4.5 to 1; edges of fields and buttons, icons, marks and the focus ring 3 to 1 against what is beside them. The pairs in [names](../../../../ClinicHub.Web/src/ui/theme/names.md) are already measured. A pair that isn't there must be measured before use.

**X2. Size to press:** at least `target` both ways, everywhere, also for links in lines and for the close button.

**X3. Focus is always visible:** a ring `focus-width` wide in `focus`, `focus-gap` away from the control; `bar-focus` on everything that lies in the bar, the search field and the skip link included, `on-call` on anything in `call`. Never removed, never hidden under a sticky strip: the scroll padding is the sum of all sticky strips on the screen at that moment, inside panels too. On a tablet the page behind an open panel is inactive, so nothing under the panel takes the focus.

**X4. Works at 200% zoom, at 320 px wide, and with the person's own text spacing.** Heights are minimums, never fixed around text.

## Keyboard

**X5. The page's frequent task can be done from start to end without a mouse,** without passing through things that have nothing to do with it. Counted from the end of one act to the end of the next: at most 4 keys on a list (L17a). The result line and the call come directly before the list in the order of focus. In a record one Tab after the name offers a jump to the section used most. The first Tab on a page offers «اذهب إلى القائمة» (or the content), which skips the bar. Order of focus is the reading order.

**X6. What people expect:** Tab moves between controls, arrows within a list of choices or lines, Enter opens or presses, Space presses or ticks, Esc closes the top thing. A list of lines is one stop for Tab; arrows move between lines, Tab goes into the line's buttons. The same for lines that open a page. No shortcut from a single letter. Page-specific keys only if the task names them, and then they are written on the button.

**X7. Focus goes where the work went.** Window opened: as in A10. Panel opened: its first field. A panel without fields: its title, without a ring. Closed: back to what opened it. **If the focused thing is gone or replaced, the focus goes to what took its place** («تأكد الآن», the next line), else to the section's heading. Never to nothing. New lines arriving never take the focus.

## Screen reader

**X8. Real elements:** `button`, `a` with an address, `label`, `table` or `ul` for lists, `h1` once and headings in order, `main`, `nav`, `dialog`. Accessible names contain the visible words, and buttons that repeat on lines carry the name: «أدخل علي حسن، رقم 5».

**X9. Say what changed:** one empty polite live region exists from the first load, and the sentence of a result, a saved mark, numbers someone waited for and the end of loading go into it (the sentence only, not the buttons' words); an error that stops the work is an alert. A live list announces only what needs an act: «الدكتور يطلب رقم 5».

**X10. Errors and help are tied to their field** (`aria-describedby`, `aria-invalid`). For a group of choices, to the `fieldset`. A disabled button's reason is tied to it too.

## Right to left and two languages

**X11. The page sets `lang` and `dir`; styles use start and end only.** No left, right, or `text-align: left`. Parts that open elsewhere in the document get the same direction.

**X12. What turns around:** order, panels, arrows for back and next, progress. **What doesn't:** the clock, check, phone and search icons, logos, pictures, phone numbers, codes.

**X13. Isolate mixed text:** every name, number with a sign, phone, code and English word inside Arabic is in `<bdi>` or has its own `dir`. Phone numbers are `dir="ltr"` and still start at the start side. Test «دواء أ 500», «0100 000 0184», «+100».

**X14. Arabic letters are never spaced apart, slanted, or in capitals,** and never cut at the top or bottom: no fixed heights on text, no `line-tight` on two lines.

**X15. English uses the same layout mirrored,** not another design. Either language may be a third longer: buttons grow, labels wrap.
