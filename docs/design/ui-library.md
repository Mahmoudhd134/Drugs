# The library behind the parts

The parts of `ClinicHub.Web/src/ui` are our own copies in the way of shadcn/ui: the markup and the styles are ours, the behaviour (focus, keyboard, screen reader, places on the screen) comes from a library without a look. One panel for a booking was built to choose it: a search by name, choices, a date, a price and a main button.

## What was tried

Arabic, by keyboard alone, at 390 × 844, 390 × 480 and 320 × 480 (the height left when the on-screen keyboard is open), in Edge.

| Need | Base UI | Result |
|---|---|---|
| Panel: focus on its title, Esc closes it and the focus returns to the button | `dialog`, not modal | works |
| Search by name: the list opens under the field and inside the screen, arrows move, Enter chooses | `combobox` | works; the results come from outside, unfiltered |
| Choices: one stop for Tab, the left arrow goes on in Arabic | `radio-group` in a `fieldset` | works |
| Price: Arabic digits are understood, the number keyboard opens, digits 0 to 9 are shown | `number-field` | works with the locale `ar-EG-u-nu-latn`; with `ar-EG` it keeps the Arabic digits |
| Date: typed, and chosen from a month that starts on Saturday | nothing: it has no date field and no calendar | React Aria |
| The main button stays on the screen, nothing scrolls sideways, no axe violation | | works at the three sizes |

## The choice

- **Base UI** (`@base-ui/react`) for every part but dates.
- **React Aria** (`react-aria-components`) for the date alone: `DateField` and `Calendar`. Its day, month and year are separate stops that say their name in Arabic and take typed digits; the month's arrows and the days' names follow the language. Building the same by hand would be the hardest part to get right. It is loaded only with the date part, and nothing else is taken from it.
- **Lucide** (`lucide-react`) for icons.

Not taken: `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`. `cx()` only joins, and the css decides by its own order, not the written one: so no two classes on one element may say the same thing in the same state (`menu/look.ts` keeps an item apart from its colours). And the few movements are in `ui.css`.

| Package | Licence |
|---|---|
| `@base-ui/react`, with `@base-ui/utils`, `@floating-ui/*`, `reselect` | MIT |
| `react-aria-components`, with `react-aria`, `react-stately`, `@internationalized/*`, `@react-types/shared`, `@swc/helpers` | Apache-2.0 |
| `aria-hidden`, `client-only` | MIT |
| `lucide-react` | ISC |
| Fonts Readex Pro and Rubik (`src/ui/theme/fonts`) | OFL-1.1 |
