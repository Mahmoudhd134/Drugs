# Themes

A theme is a clinic's choices, nothing else. The shades are calculated from them, so a better calculation reaches every clinic without saving anything again.

| File | What it is |
|---|---|
| `fixed.json` | the values that are the same in every theme: meaning colours, sizes, times. Edit here |
| `looks/<id>.json` | a ready-made look. Edit here |
| `theme.schema.json` | the shape of a theme |
| `derive.ts` | from the choices to the shades |
| `look.ts` | the same at run time, for a clinic's own colour: the shades and the css of a root |
| `css.ts` | how values become css, for both |
| `build.mjs` | writes `fixed.css`, `looks/<id>.css` and `names.css` (the names a class may use): `npm run build:theme` |
| `check.mjs` | proves the calculation: `npm run check:theme` |
| `names.md` | what each name is for |
| `fonts/` | the two fonts, each with its licence |

The css files are generated: change the json or `derive.ts`, run `npm run build:theme`, and commit both. CI fails when they differ.

## The shape

The same object can come from an API or lie as a file here.

| Field | Values |
|---|---|
| `version` | `1`. A new shape gets a new number |
| `id` | short name in Latin letters |
| `name.ar`, `name.en` | as people read it |
| `colour` | any `#RRGGBB`. Never refused |
| `topBar` | `light` or `dark`: both are shades of the colour |
| `corners` | `slight`, `medium`, `very` |
| `font` | `readex-pro` or `rubik` |
| `logo` | `null`, or `{ url, width, height, isLight }`. Always `null` in a ready-made look: a logo belongs to a clinic |

`nasim.json` is نسيم, the app's own look. `nabd.json` is نبض, a second look that differs in every choice, to prove that no page depends on the first.

## From choices to values

`derive` turns the object and `fixed.json` into the names a page uses, for day and night, and into `result`: which of four sentences to show under the colour, in Arabic and English (order: grey, close to a meaning, adjusted, as given). It has no dependencies and runs in a browser too. The limits are at its top: `GREY_BELOW`, and `APART` for the distance from each meaning colour, in normal, red-blind and green-blind vision.

`check.mjs` tries more than 1,000 colours with white, black and greys, light and dark bar, day and night (about 15 seconds). No text under 4.5 to 1, no edge under 3 to 1, no main button too close to a meaning colour, no clear colour turned neutral.

Not in the shape on purpose: meaning colours, sizes, spacing, places, light or dark (follows the device), printed paper.
