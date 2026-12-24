# Decisions for whoever builds and tests

The design decides these; the code and the test cases of each screen carry them out. Each one is worth a test case in every feature it touches.

| # | Decision | Rule |
|---|---|---|
| 1 | A second press does nothing, whatever moved under the pointer. For 3 seconds the whole line ignores presses; by keyboard 1 second | A4 |
| 2 | An act carries the person it was meant for and never moves on to another | A4 |
| 3 | One press, one way back, and it undoes all that the press did | A11 |
| 4 | The result and «تراجع» are on the screen at any scroll and over any panel | P16 |
| 5 | An answer that never came stays "we don't know" until it is checked, also after closing and reopening | A15 |
| 6 | What was typed stays, whatever fails or interrupts | A6, S15 |
| 7 | Enter does a dangerous act only when the focus is on its button | A10 |
| 8 | Menus and strips are whole on the screen, from 320 px up | P21, L4a |
| 9 | The focus never falls to nothing, is never covered, and never lands by itself on the opposite act | X3, X7 |
| 10 | The doctor's call moves nothing on the page and takes no focus | L4b |
| 11 | A change from another device never moves the line someone is using | L17 |
