# What each name is for

In CSS every name is `var(--name)`. Values: `fixed.css` (the same in every theme, written from `fixed.json`) and `looks/<id>.css` (written from the theme's choices). Both are in force only inside a `UiRoot`. Phone, tablet and night values switch by themselves.

In a class the kind of value comes first: `bg-surface`, `text-ink`, `text-body` (a size), `leading-body`, `font-strong` (a weight), `p-4`, `h-control`, `size-icon`, `max-w-form`, `rounded-inner`, `shadow-raised`, `duration-small`, `ease-leave`, `z-panel`; `tablet:` from 768 px, `computer:` from 1100 px. `names.css` holds the whole list of values and no other exists: no colour, size, radius, shadow or font of Tailwind's own. What isn't a value (`flex`, `grid`, `min-w-0`, `w-1/2`) is Tailwind's.

Classes are joined by `cx()` (`src/ui/cx.ts`), and `ui.css` adds a few for pages too:

| Class | For |
|---|---|
| `line-between` | on a list: a `line` between its rows. There is no `border-b`: this, or space |
| `outlined` | an edge all round, `edge-width` wide; its colour beside it: `outlined border-edge` |
| `focus-ring`, `focus-ring-inside` | the ring of a link or a row that a page makes itself; inside, where the outside would be cut |
| `tabular` | figures under each other in a column |
| `unseen` | words for a screen reader only |

## From the theme

| Name | For |
|---|---|
| `ground`, `ground-top` | the page; its shade at the top, where a theme has one |
| `surface` | groups of content, windows, panels, fields |
| `surface-quiet` | a quiet area inside a surface: an opened line |
| `sunk` | placeholders, a pressed or read-only area |
| `line` | separator between rows. Decoration only, not an edge |
| `edge` | edge of a field, checkbox, switch |
| `ink`, `ink-soft` | text, supporting text |
| `main`, `main-hover`, `main-press`, `on-main` | the main button and the text on it |
| `main-ink` | coloured text and icons that can be pressed |
| `main-soft`, `main-soft-strong` | hover of quiet things and current; chosen |
| `main-edge` | edge of a normal button |
| `focus` | the focus ring on the page. An area with its own sets `--ring` (`[--ring:var(--bar-focus)]`), and `focus-ring` draws that |
| `brand`, `on-brand` | the square with the clinic's letter (`letter` in size, `radius-mark`), only there. Its edge: `on-bar-soft` |
| `bar`, `on-bar`, `on-bar-soft` | the top bar, its text, its supporting text and small edges |
| `bar-lift`, `on-bar-lift` | the current destination, and hover, in the bar |
| `bar-count`, `on-bar-count` | the count on the bell |
| `bar-focus` | the focus ring in the bar. `focus` is not safe there |
| `font` | the only font family |
| `radius-mark`, `-control`, `-field`, `-inner`, `-surface`, `-sheet` | see K10 |

## Fixed: meaning

`danger`, `paid`, `caller` each have: the name itself (the fill of a button; of `caller` the fill of a mark, never of a button, K3), `-hover`, `-press`, `on-…` (text on it), `-ink` (text), `-soft` (tint), `-edge` (edge). `owed` has only `-ink`, `-soft`, `-edge`: it is never filled. The call has `call`, `on-call`, `call-edge` and is the same day and night; `call-line`, the edge round the called person's line, lies on the page itself, so it is the call's edge by day and the call's colour at night. A button on it: `surface` with `ink`, edge `call-edge`. Its focus ring: `on-call`, never `focus`.

## Fixed: the rest

| Names | For |
|---|---|
| `text-small` … `text-number` | K11 |
| `line-tight`, `line-body`, `line-read`, `measure` | K13, L5 |
| `weight-body`, `-label`, `-strong`, `-number` | K12 |
| `space-1`, `2`, `3`, `4`, `5`, `6`, `8`, `10`, `12` | K14 |
| `target` | the smallest thing to press |
| `control`, `control-big`, `control-line` | height of controls; of a button on a line |
| `icon`, `tile`, `width-field-short` | an icon, the number tile, a field for a short answer |
| `page-top`, `row-strip`, `bottom-bar` | the title's row; a strip or a session line; the phone's bottom bar |
| `row-list`, `row-setting`, `bar-height` | lines and the bar |
| `width-panel`, `-dialog`, `-form`, `-page`, `-list`, `-search` | L1, L5, L7 |
| `edge-width`, `focus-width`, `focus-gap` | edges and the focus ring |
| `shadow-raised`, `-panel`, `-dialog`, `scrim` | K9, P19. `shade` and `shade-strength` are only their ingredients |
| `time-press`, `-small`, `-move`, `-breathe`, `ease-in-place`, `ease-leave` | K16 |
| `layer-sticky`, `-panel`, `-dialog`, `-message` | what lies over what (`z-index`) |
| `logo-plate`, `logo-plate-dark` | behind a logo, day and night; the dark one for a light logo |
| `logo-width` | the place of a logo, `letter` high: the same for every logo |

No part draws with these; they are there for a page: `caller` as a fill with `caller-hover`, `caller-press`, `on-caller`, the edges `caller-edge`, `paid-edge`, `owed-edge`, and `line-read`.

## Pairs already measured

Safe in every theme, day and night (`npm run check:theme`):

- Text: `ink`, `ink-soft`, `main-ink` on `surface`, `surface-quiet`, `ground`, `sunk`, `main-soft`, `main-soft-strong`. `ink` also on `danger-soft`, `paid-soft`, `owed-soft`, `caller-soft`. Each `…-ink` on its own `…-soft`, on `surface`, `surface-quiet`, `ground`. Each `on-…` on its own fill, hover and press.
- Edges and marks: `edge`, `main-edge`, and the edge of each meaning on `surface` and `surface-quiet`; `edge` and `main-edge` also on `ground`; `main-edge` also on `main-soft` and `main-soft-strong`; filled buttons on `surface`, `surface-quiet`, `ground`; `focus` on every surface and on `caller-soft`; `on-bar-soft` and `bar-focus` on `bar`; `call-edge` and `on-call` on `call`; `call-line` on `surface`, `surface-quiet` and `ground`; `owed-edge` on `surface`. `ink-soft` on `sunk` for a disabled button.
