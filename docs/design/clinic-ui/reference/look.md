# Look

A product people believe was made this year by a good team: soft surfaces, real depth, round corners, clear type, movement that explains. It must never look like an old desktop program, and never like a poster.

**K1. Only names.** Colours, sizes, radii, shadows, fonts, times come from the [theme's names](../../../../ClinicHub.Web/src/ui/theme/names.md). If a name doesn't exist you don't need it, or it is a gap to report. Allowed as plain numbers: 0 (`0px` inside `calc`), 1 without a unit, percentages, `fr`, the widths in a media query, and `ch` for the width of a column or a repeated button.

**K2. What a theme changes:** the main colour and its shades, the bar, the tint of the surfaces, the radii, the font, the logo. **What it never changes:** meaning colours, sizes, spacing, places. So never lean on the hue: don't write "the blue button", don't draw a picture in the clinic's colour, and leave room for either font: a column or a button that repeats on lines gets a minimum width that holds its longest text in both, so nothing shifts when the theme changes. Day and night follow the device. There is no switch for it.

## Colour

**K3. Meaning colours have one meaning each, and never decorate.**

| Name | Means | Nowhere else |
|---|---|---|
| `danger` | allergy, danger, error, a dangerous act | not for debt, not for "required", not for a count |
| `call` | the doctor calls the next person | the only strong colour that fills an area (P13) |
| `owed` | money still owed | always a soft tint |
| `paid` | paid, and taking money | not for "saved" or "active" |
| `caller` | the person on the phone: the heading of their panel | not on buttons |

**K4. One loud thing.** In a resting page at most one filled button in `main`, and no large area at full strength except a call. Everything else is surface, ink and soft tints. Test: blur the picture until words can't be read; what remains must be who is next, and what to press.

**K5. Text is `ink`; what supports it is `ink-soft`.** Coloured text is only for something to press (`main-ink`) or a meaning (`…-ink` names). Never lighter than `ink-soft`, never made faint with opacity.

**K6. One tint, one meaning.** `main-soft`: the person inside now, and hover. `main-soft-strong`: chosen in a form, and next in the queue's tile. Open in the panel: L14. Each with one more sign: a check, a bar, a filled tile, weight.

## Surfaces and depth

**K7. Separate by surface and space, not by lines.** The page is `ground`, all of it. Groups of content are `surface` with `radius-surface` and `shadow-raised`. Inside a surface: space first, then a `line` between rows. **No box inside a box inside a box:** two levels at most.
- Right: one white surface holding all the lines, thin separators, a soft shadow.
- Wrong: every section in a dark outline, every line in its own framed card.

**K8. Outlines** only on what is pressed or typed in, and on focus. Never around text or groups.

**K9. Three depths:** `shadow-raised` lies on the page, `shadow-panel` is beside it, `shadow-dialog` is above it. No other shadow, no glow, no gradient, no pattern or wave, no blur behind things.

**K10. Corners belong together.** Window and phone sheet `radius-sheet`, page surfaces `radius-surface`, blocks inside them `radius-inner`, buttons `radius-control`, fields `radius-field`, marks and tiles `radius-mark`. An inner corner is never rounder than the one around it. Fully round only for a switch and the bell's count.

## Type

**K11. Eight sizes, by job.** `text-small` only for a time or note nobody must read to act. `text-support` for help and facts. `text-body` for everything read or typed. `text-strong` for the name in a line. `text-section`: the title of a section, a panel or a window. `text-title`: the title of a page. `text-name`: the name a record is about, and the number in a call. `text-number`: a number read from across the room, if the feature's document asks for one. At most 5 sizes in one view, the bar not counted.

**K12. Weight makes the order:** `weight-number` for numbers people look for, `weight-strong` for headings and names, `weight-label` for labels and buttons, `weight-body` for the rest. In a line, the number and the state are heavier than everything but the name.

**K13. Line height** `line-body`; `line-read` for a paragraph; `line-tight` only for a one-line title. Numbers that line up use tabular digits. Text starts at the start side; only a lone number in a tile is centred.

## Space

**K14. Close means related.** Label to field `space-2`, inside a group `space-2` or `space-3`, between groups `space-6`, between sections `space-8`. The gap around a group is always bigger than the gaps in it. A surface has `space-4` to `space-6` inside.

**K15. Density follows the work:** lists are tight (`row-list`), settings open (`row-setting`), forms in between. Don't fill an empty half screen with bigger things.

## Motion

**K16. Things move only to show what changed because of an act.** Nothing moves on opening a page. No movement on its own, except the call (P13) and the working mark.

| What | How | Time |
|---|---|---|
| Press | shrinks a little, colour changes | `time-press` |
| Hover, small change of state | colour | `time-press` |
| Mark, result line, menu | fades in and slides `space-2` | `time-small` |
| Line opens, list reorders | the others glide to their new place | `time-move` |
| Panel | slides in from the end side | `time-move` |
| Window; phone sheet | fades and grows slightly; comes from below | `time-small`; `time-move` |
| Leaving | the same way back, with `ease-leave` | `time-small` |

**K17. Never makes anyone wait:** pressing works during a movement. Move with `transform` and `opacity`; only an opening line may change height. With reduced motion everything arrives in place at once and the colour alone tells the change.
