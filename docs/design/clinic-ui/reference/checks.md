# Checks before saying it is done

Write how each number was measured. What you didn't check, say so.

## By machine

From `ClinicHub.Web`:

1. `npx eslint src` and `npm run check:ui`: no value by hand, no left or right, no unknown name. A comment doesn't switch the rule off. A place that truly needs a value needs a name for it: report it under Gaps.
2. `node tools/ui-checks/page.mjs <pictures folder> 1366x650,390x700 <address> …`: no script error, no sideways scroll, no small target, no cut text, no control off the screen, no axe violation. The same with `900x700,320x700` and `NOAXE=1`: every state at 320, in both languages. Then again with `DARK=1`, and with `LOOK=nabd`. Then `FOCUS=1 NOAXE=1` on the main states: Tab goes through the page and no focused control may be covered. `BROWSER=msedge` uses the installed Edge, where Playwright's own browser is missing. It needs a running page: the app, or the gallery of the parts (`npm run gallery`).
3. The same pages in English.

What the scripts can't see: a second press, focus order, words. Those are by hand, below.

The same things run as tests on the feature.

## By eye: open every picture

- [ ] Blurred until unreadable: the first thing seen is the one that matters, and there is one main button (K4).
- [ ] In 5 seconds: what page is this, whose, what do I press next?
- [ ] 10 lines at 1366×650, 5 at 390×700, for a list (L11).
- [ ] Every coloured thing has a word and its own meaning (K3, P11).
- [ ] No box in a box in a box, no outline around text, corners agree (K7 to K10).
- [ ] Beside the last page built, it looks like the same product.
- [ ] Someone standing beside the screen learns nothing about a patient's money, reason or health (L4d).
- [ ] In the second theme: nothing moved, nothing unreadable, nothing still in the first theme's colour.
- [ ] Arabic letters whole, numbers and phone numbers in the right order (X13, X14).

## By hand

- [ ] The most frequent task with the mouse: count the presses (A1). Then with the keyboard alone (X5).
- [ ] Press the main act twice, the second time after 0.25, 0.6 and 1.5 seconds, by mouse and by Enter: nothing else happens (A4).
- [ ] Do an act with the page scrolled to its end, and one inside a panel on the phone: the result and «تراجع» are on the screen (P16).
- [ ] Phone: the bottom bar hides with the keyboard; menus are whole.
- [ ] The dangerous act: read the window aloud. Does it say what, to whom, what stays, and whether it can be taken back (A10)? Press Enter at once: nothing harmful happens.
- [ ] Stop the answer from coming, then fail it, then lose it halfway: three different sentences, nothing typed is lost (A15).
- [ ] Every state in S1 opened and seen.
- [ ] Reduced motion on: everything still understandable (K17).

## The report

What was built · assumptions (frequency, people) · gaps, one line each · measured results · not checked.
