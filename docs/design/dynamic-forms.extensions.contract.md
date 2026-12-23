# Dynamic forms feature 3 (extensions): contract

Status: T0, phase A (rules and cases; the compiled contract follows feature 2's control contract). The rules below add precision to [the design](dynamic-forms.md) § 6 and never change it. Business rules: [business (Arabic)](../features/dynamic-forms/business.md). Coders and test writers work from this file and the compiled contract; a rule or contract change goes through the feature session to both sides.

D12 governs everything here: no clinical option lists, no normal ranges, no exam templates. Whoever builds a form supplies that content.

## 1. The controls

Twenty-six palette items in five categories, each a folder and a registry line. `kind`: **field** is one `FieldNode`; **group** is an `ElementNode` that generates flat fields (the POC's `fields`).

**Why these shapes.** RJSF honors `ui:widget` on primitives and arrays only (an object goes to its `ObjectField`), and feature 2's contract proves two composite shapes: a generated group of flat fields and an array of objects. So a value is a primitive, an array, or a group, never a bare object. A group is used where an expression must read the parts (`model.bp_systolic`) or a part is computed; a short array is used where one label and one error fit (a date range).

| Category (order after Content) | Item | `type` | Kind | Value |
|---|---|---|---|---|
| **Advanced inputs** `advanced` | Date and time | `dateTime` | field | `"YYYY-MM-DDTHH:mm"` |
| | Date range | `dateRange` | field | `[from, to]`, each `"YYYY-MM-DD"` |
| | Duration | `duration` | field | `[amount, unit]`, such as `[3, "week"]` |
| | Number with unit | `unitNumber` | field | number |
| | Slider | `slider` | field | number |
| | Rating | `rating` | field | integer from 1 |
| | Searchable dropdown | `searchSelect` | field | option value (string) |
| | Multi-select chips | `chips` | field | string[] in the options' order |
| | Free tags | `tags` | field | string[] in the order entered |
| | Rich text | `richText` | field | HTML string |
| **Scales and scores** `scales` | Number scale | `numberScale` | field | number |
| | Labeled scale | `labeledScale` | field | option value (string) |
| | Scored list | `scoredList` | group | `<key>_<itemKey>`: score; `<key>_total`: number |
| **Measurements** `measurements` | Blood pressure | `bloodPressure` | group | `<key>_systolic`, `<key>_diastolic`: integers |
| | Height and weight | `heightWeight` | group | `<key>_height`, `<key>_weight`, `<key>_bmi`: numbers |
| | Temperature | `temperature` | field | number |
| | Pulse | `pulse` | field | integer |
| | Respiratory rate | `respiratoryRate` | field | integer |
| | SpO2 | `spo2` | field | integer |
| | Glucose | `glucose` | field | number |
| **Paired and repeating** `paired` | Paired block | `paired` | group | `<measurementKey>_<sideKey>`: the measurement's control's value |
| | Right/left/both picker | `sidePicker` | field | `"right"`, `"left"` or `"both"` |
| | Repeating rows | `repeatingRows` | field | `[{ <columnKey>: value }]` |
| **Diagrams and drawing** `diagrams` | Drawing | `drawing` | field | `Stroke[]` (§ 8.1) |
| | Numbered pins | `pins` | field | `[{ x, y, note? }]` |
| | Signature | `signature` | field | `Stroke[]` |

## 2. Rules for every control

| # | Rule |
|---|---|
| C1 | **Empty is `undefined`**: never `""`, `[]`, `null`, `NaN` or Quill's `<p><br></p>`. So `required` in the schema is the whole required rule. `toSchema` never sets `minItems` for it: RJSF fills an array up to `minItems` with blank items by default |
| C2 | **A value of the wrong shape** (only an expression can write one) shows as empty and never crashes; Check reports an error (the schema's, or `invalidValue`) |
| C3 | **Broken config** (expressions can set any `config.*`, and definitions aren't validated, D3 and D4): every widget, card and `toSchema` read the config through `normalize<X>Config` in `logic.ts`. A missing or wrongly typed setting takes its default; it never throws |
| C4 | **`disabled` or `readonly`:** the value shows and nothing can change it: no `onChange`, the inner buttons disabled |
| C5 | Every inner button is `type="button"`, and Enter in an inner input never submits the form |
| C6 | Every control works from the keyboard, except freehand strokes (drawing, signature: path-dependent input). A required drawing or signature is accepted as needing a pointer |
| C7 | Every input has an accessible name from the label, also with `hideLabel`. Parts add theirs: `<label> <part>` |
| C8 | **Direction is the form's** (`useTheme().direction`, D18), never the UI's: an LTR form in the Arabic UI isn't mirrored. Numbers and date inputs are always `dir="ltr"` inside |
| C9 | The control's own texts (From, To, Add row, Clear, unit names) follow the UI language. Text the author typed shows as typed. Validation messages follow the UI language (§ 2.1) |
| C10 | **Default texts** (Right, Left, a measurement's label, "Option 1") are written once, in the UI language, when the control is dropped. After that they are the form's content and don't change with the UI language |
| C11 | **No medical content in any default** (D12): no `min`, `max` or flag on a measurement, no clinical option, an empty measurements list in the paired block |
| C12 | **Phone (375 px):** no horizontal page scroll, no cut text, touch targets at least 44 by 44 px on a coarse pointer |
| C13 | **The builder card** is a static picture: nothing focusable, no `onChange`, no Quill or canvas handlers |
| C14 | **Number inputs** take Western and Arabic-Indic digits and `.` or `٫`, through Basics' number parser (N9). Text that can't be read is cleared on blur and the value stays empty |
| C15 | A control's rules are in `logic.ts` beside it: pure, no React and no i18n, returning a message key and its parameters. Each file joins `PURE_LOGIC` and the StrykerJS list |
| C16 | Preview's Clear resets everything inside a control too: a tag's pending text, blank rows, strokes in progress, a slider's state |
| C17 | A group hidden by `hidden` is out of the data and out of what expressions read, computed parts included (§ 5.6 of the design) |
| C18 | Option lists use Basics' option shape and editor (N9). Repeated options: the first is kept. An option list that is empty shows `forms.ext.noOptions` and the schema falls back to `enum: [""]` (the POC's gotcha) |
| C19 | **A setting that contradicts another** (`min` above `max`, a low flag above a high one) shows a warning in the properties panel and doesn't block Save (D4). At run time § 4 to § 8 say what wins |
| C20 | A value that went stale when the draft's settings changed in the same Preview (a rating above the new `max`, an option removed) is reported by Check as usual and never crashes |

### 2.1 Validation messages

Added to `forms.validation.*` in both locales. Required and the schema's keywords are feature 2's. Arabic: business doc.

| Key | English | Parameters |
|---|---|---|
| `invalidValue` | This value isn't valid. | |
| `beforeMin` | Must be on or after {{min}}. | `min` |
| `afterMax` | Must be on or before {{max}}. | `max` |
| `rangeIncomplete` | Enter both dates. | |
| `rangeOrder` | The end date can't be before the start date. | |
| `rangeSameDay` | The two dates must be different days. | |
| `integerOnly` | Enter a whole number. | |
| `notNegative` | Can't be negative. | |
| `mustBePositive` | Must be greater than zero. | |
| `selectAtLeast` | Select at least {{min}}. | `min` |
| `bothRequired` | Enter both values. | |
| `rowsAtLeast` | Add at least {{min}} rows. | `min` |
| `rowCell` | Row {{row}}, {{column}}: {{message}} | `row`, `column`, `message` |
| `pinNote` | Write a note on pin {{n}}. | `n` |

## 3. Needs from feature 2's control contract

Written before it exists. Each is what these rules rest on; where a need isn't met, Phase B reports it instead of working around it silently.

| # | Need | For |
|---|---|---|
| N1 | Groups: the POC's `fields(node)` on elements, with generated fields inside `allFields` (schema, name check, uniqueness, required, hidden), and the `View` placing them | Paired, blood pressure, height and weight, scored list |
| N2 | **A computed part:** a group's hook `compute(node, model) → { name: value }`, run with `model.*` expressions and before them, so an expression can read `model.x_total`. Its result is in the data and in what expressions read | BMI, scored total |
| N3 | **A group-level rule:** `validate(node, model) → [{ name, message }]`, since a generated field's `validate` sees only its own value | Both-or-neither in blood pressure, positive height and weight |
| N4 | Registry entries that aren't in the palette, usable as a generated field's `type` | The read-only computed number, a scored item's radio list |
| N5 | `defaultConfig` with context: the UI's translator and the names in use, so a group's `key` fills automatically and uniquely (`bp_1`) as a field's name does | C10, group keys |
| N6 | How `validate` returns a translatable message: a key and parameters | § 2.1 |
| N7 | A helper that checks one value against one schema and returns the message `transformErrors` would give | Repeating rows' cells (§ 7.3) |
| N8 | Basics' widgets use the `label` prop as their accessible name when `hideLabel` is set | C7, paired cells |
| N9 | Exported from `controls/shared`: the option shape and `OptionsEditor`, number and text inputs for config editors, Basics' number parser, the name-rule check, and the frontend search folding the palette uses (أ/ا) | C14, C18, searchable dropdown, tags |
| N10 | A way for a control to refuse Save on its own config: `configErrors(config) → messages`, the same as a repeated field name | Repeating rows' column keys, which aren't field names |
| N11 | The form's direction reaches widgets through `useTheme().direction` | C8 |

## 4. Advanced inputs

### 4.1 Date and time (`dateTime`)

| # | Rule |
|---|---|
| DT1 | Config: `min?`, `max?`, both `YYYY-MM-DDTHH:mm`. Default: neither |
| DT2 | Value: local time as typed, no zone or seconds. Native `datetime-local` input, `dir="ltr"`, full width. Cleared or half typed: `undefined` |
| DT3 | `validate`: outside the format `invalidValue`; before `min` `beforeMin`; after `max` `afterMax`. Exactly `min` or `max` passes. `min` above `max`: neither applies |

### 4.2 Date range (`dateRange`)

| # | Rule |
|---|---|
| DR1 | Config: `min?`, `max?` (`YYYY-MM-DD`), `allowSameDay` (default true) |
| DR2 | Two native date inputs named `<label> From` and `<label> To`. While one is empty the value holds `""` for it: `["2026-01-01", ""]`. Both empty: `undefined` |
| DR3 | `validate`, in order: only one filled, `rangeIncomplete` (also when not required); not `YYYY-MM-DD` or a calendar date that doesn't exist, `invalidValue`; `to` before `from`, `rangeOrder`; same day with `allowSameDay` off, `rangeSameDay`; `from` before `min`, `beforeMin`; `to` after `max`, `afterMax` |
| DR4 | Side by side from 600 px, stacked below. "From" comes first in the form's reading order |

### 4.3 Duration (`duration`)

| # | Rule |
|---|---|
| DU1 | Config: `units`, an ordered subset of `minute`, `hour`, `day`, `week`, `month`, `year`, at least one (default `hour`, `day`, `week`, `month`); `integer` (default true). The editor won't untick the last unit |
| DU2 | An amount input and a unit select; the unit starts at the first in `units`. With one unit the select is plain text. Unit names follow the UI language; the stored unit is the code |
| DU3 | Value: `[amount, unit]`. Amount empty: `undefined`, whatever the unit. Changing the unit with no amount changes no value, and the choice stays on screen |
| DU4 | `validate`: not `[number, unit in units]`, `invalidValue`; negative, `notNegative`; a fraction with `integer` on, `integerOnly`. Zero passes |

### 4.4 Number with unit (`unitNumber`) and out-of-range flags

| # | Rule |
|---|---|
| UN1 | Config: `unit` (typed, default empty), `min?`, `max?`, `step?`, `integer` (default false), `flag` (below). The unit is an end adornment, `dir="ltr"`; empty means none |
| UN2 | Value: a number. Schema: `number` or `integer`, with `minimum` and `maximum`. `min` above `max`: neither applies |
| FL1 | `flag: { low?, high?, text? }`, offered on `unitNumber`, the five shortcuts, each blood pressure part and BMI. No default (C11) |
| FL2 | `flagState(value, flag)`: flagged when `value < low` or `value > high`. Exactly `low` or `high` isn't flagged. An empty value isn't flagged. `low` above `high`: no flag |
| FL3 | Flagged: an icon and the text beside the input (`text`, or `forms.ext.flag.outOfRange`), never color alone. It never blocks Check and isn't in the data |

### 4.5 Slider (`slider`)

| # | Rule |
|---|---|
| SL1 | Config: `min` 0, `max` 100, `step` 1, `showValue` true. `min` not below `max`, or `step` not above 0: the range 0 to 100, step 1 |
| SL2 | Untouched: `undefined`, the thumb faint at `min`, the value shown as `—`. Required and untouched fails Check |
| SL3 | The first press sets a value even at `min`: MUI fires no change when the value doesn't move, so the widget also listens to `onChangeCommitted` |
| SL4 | A clear button (`forms.ext.clear`) shows once there is a value and goes back to `undefined` |
| SL5 | Arrow keys, Home and End. In an RTL form `min` is on the right. Full width, `touch-action: none` on the thumb only |
| SL6 | Schema: `number`, `minimum`, `maximum` |

### 4.6 Rating (`rating`)

| # | Rule |
|---|---|
| RA1 | Config: `max` 5, an integer from 1 to 10 (a value outside is clamped) |
| RA2 | Value: integer 1 to `max`. Pressing the current rating clears it. Schema: `integer`, `minimum` 1, `maximum` |
| RA3 | Stars fill from the form's reading start and wrap on a phone rather than scroll |

### 4.7 Searchable dropdown (`searchSelect`)

| # | Rule |
|---|---|
| SS1 | Config: `options`, `placeholder`. Search folds with the app's rules (N9), so أ finds ا |
| SS2 | Value: the option's value. Only listed options can be picked. Cleared: `undefined`. Schema: `string`, `enum` |

### 4.8 Multi-select chips (`chips`)

| # | Rule |
|---|---|
| CH1 | Config: `options`, `minSelected?`, `maxSelected?`. `minSelected` above `maxSelected`: neither applies |
| CH2 | Every option is a toggle chip, wrapped, `aria-pressed`. Value: selected values **in the options' order**, whatever the click order. Last one off: `undefined` |
| CH3 | At `maxSelected` the unselected chips are disabled and the selected still toggle |
| CH4 | `validate`: fewer than `minSelected` selected, `selectAtLeast`. Only when something is selected or the field is required: empty and not required passes |

### 4.9 Free tags (`tags`)

| # | Rule |
|---|---|
| TG1 | Config: `maxTags?`, `maxLength` 50, `suggestions` (typed, default empty), `placeholder` |
| TG2 | A tag is added by Enter, `,`, `،` or leaving the input; pasted text splits on those separators and new lines. Enter while composing (IME) doesn't add. Enter never submits (C5) |
| TG3 | Trimmed; blank is ignored; longer than `maxLength` is cut. A repeat by the app's folding is ignored and the text clears |
| TG4 | Value: in the order entered. Backspace in an empty input removes the last tag. Last one removed: `undefined` |
| TG5 | At `maxTags` the input is disabled and says so (`forms.ext.tags.full`) |

### 4.10 Rich text (`richText`)

| # | Rule |
|---|---|
| RT1 | The app's `QuillEditor`, moved from `features/prescription/components` to shared code (forms can't depend on prescription; D1), with its toolbar: bold, italic, underline, lists, direction, alignment, clean. Each button is named (axe) as the prescription editor's are |
| RT2 | Config: `placeholder`. Images and other embeds are off, also on paste |
| RT3 | Value: the HTML. No text once tags and spaces are removed: `undefined` (`isEmptyHtml`). Opening the form changes nothing (no `onChange` on mount) |
| RT4 | **HTML only enters through Quill's clipboard (Delta), never `innerHTML` or `dangerouslySetInnerHTML`**: a `<script>` or `onerror` in a value doesn't run |
| RT5 | Text starts at the form's reading side. The toolbar wraps on a phone. Disabled: `enable(false)` |

## 5. Scales and scores

### 5.1 Number scale (`numberScale`)

| # | Rule |
|---|---|
| NS1 | Config: `min` 0, `max` 10, `step` 1, `lowLabel`, `highLabel` (typed, default empty) |
| NS2 | `scalePoints(config)`: from `min` by `step`, none above `max`, without float noise (0.1 steps give 0.3, not 0.30000000000000004). At most 21 points; a longer scale is cut at 21 and the editor warns. `min` above `max` or `step` not above 0: 0 to 10, step 1 |
| NS3 | One button per point, as a radio group (arrow keys move and select). Pressing the current one clears. Wraps on a phone, in the form's reading order; `lowLabel` at the start, `highLabel` at the end |
| NS4 | `validate`: not one of the points, `invalidValue` |

### 5.2 Labeled scale (`labeledScale`)

| # | Rule |
|---|---|
| LS1 | Config: `options`. Default: three generic options, written at drop (C10) |
| LS2 | Value: the option's value. Pressing the current one clears. Schema: `string`, `enum` |
| LS3 | One row from 600 px, stacked below. Radio group by keyboard |

### 5.3 Scored list (`scoredList`, group)

| # | Rule |
|---|---|
| SC1 | Config: `key`, `title`, `required`, `showTotal` true, `totalLabel`, `items: [{ id, key, label, options: [{ label, score }] }]`. Default: one generic item with two generic options scored 0 and 1 (C10). A new item copies the last item's options |
| SC2 | Generates `<key>_<itemKey>` per item with at least one option (no options: no field) and `<key>_total` (computed, N2) |
| SC3 | An item's value is the score. Pressing the chosen option clears it. Two options in one item with the same score: the editor warns, and the first one shows as chosen |
| SC4 | `scoreTotal`: the sum of the answered items, rounded to 2 decimals; negative and decimal scores count; none answered: `undefined` (shown `—`). A score that isn't a finite number counts as 0 |
| SC5 | `required` makes each item required, never the total. `showTotal` off hides the display only; the total stays in the data |
| SC6 | A total reacts at once, and `model.<key>_total` is readable by expressions |
| SC7 | The item label and its options on one line from 600 px, stacked below |

## 6. Measurements

### 6.1 Blood pressure (`bloodPressure`, group)

| # | Rule |
|---|---|
| BP1 | Config: `key`, `label`, `required`, `unit` `mmHg`, `systolicLabel`, `diastolicLabel` (written at drop), `systolicFlag`, `diastolicFlag`. No `min`, `max` or flag (C11) |
| BP2 | Generates `<key>_systolic` and `<key>_diastolic`, integers, on one line as `120 / 80 mmHg`, `dir="ltr"` |
| BP3 | **Both or neither**, also when not required: one filled gives `bothRequired` on the empty one (N3). 0 counts as filled. `required`: both |
| BP4 | No rule ties the two values together: systolic below diastolic isn't refused (D12) |

### 6.2 Height and weight with BMI (`heightWeight`, group)

| # | Rule |
|---|---|
| HW1 | Config: `key`, `label`, `required`, `heightLabel`, `weightLabel`, `bmiLabel`, `bmiFlag`. Fixed units: cm and kg |
| HW2 | Generates `<key>_height`, `<key>_weight`, `<key>_bmi` (read-only, computed, N2). Side by side from 600 px, stacked below |
| HW3 | `bmi(heightCm, weightKg)` = weight / (height / 100)², rounded to 1 decimal. Height or weight missing, not above 0, or a result that isn't finite: `undefined` |
| HW4 | `required` covers height and weight, never BMI. A height or weight not above 0: `mustBePositive` (N3) |
| HW5 | Only BMI's number and the author's flag: no category words (D12) |

### 6.3 Shortcuts (`temperature`, `pulse`, `respiratoryRate`, `spo2`, `glucose`)

`unitNumber`'s widget and rules (§ 4.4) with their own `type`, palette line and defaults. The author can change everything. Nothing else is set (C11).

| `type` | Label (en / ar, at drop) | Unit | `integer` | `step` |
|---|---|---|---|---|
| `temperature` | Temperature / الحرارة | `°C` | false | 0.1 |
| `pulse` | Pulse / النبض | `/min` | true | 1 |
| `respiratoryRate` | Respiratory rate / التنفس | `/min` | true | 1 |
| `spo2` | SpO2 / الأكسجين | `%` | true | 1 |
| `glucose` | Glucose / السكر | `mg/dL` | false | 1 |

## 7. Paired and repeating

### 7.1 Paired block (`paired`, group)

| # | Rule |
|---|---|
| PA1 | Config: `title`, `layout` (`sidesAsRows`, default, or `sidesAsColumns`), `sides`, `measurements: [{ id, key, label, type, required, config }]` (default empty, C11) |
| PA2 | `sides`: two, `right` and `left`, labeled Right and Left at drop; a third (`both`) can be added and removed. Keys and labels are editable. A label change never changes a key |
| PA3 | Generates `<measurementKey>_<sideKey>`, labeled `<label> <side label>` for errors, `hideLabel` in the cell. Names go through the form's name check: invalid or repeated shows red and refuses Save |
| PA4 | A measurement's `type` is any field control except `repeatingRows`. Its config is the control's default with the author's over it |
| PA5 | A drawing measurement on a fundus background shows the chosen background on the first side and its mirror on the second (`backgroundForSide`) |
| PA6 | A table, the first side first in the form's reading order. Below 520 px one card per row, each cell with its heading. No measurements: the fill look shows nothing, the builder a hint |

### 7.2 Right/left/both picker (`sidePicker`)

| # | Rule |
|---|---|
| SP1 | Config: `rightLabel`, `leftLabel`, `bothLabel` (written at drop), `allowBoth` true |
| SP2 | Value: `right`, `left` or `both`, whatever the labels. Pressing the current one clears. Schema: `string`, `enum` (without `both` when `allowBoth` is off) |
| SP3 | One line, sharing the width, in the form's reading order |

### 7.3 Repeating rows (`repeatingRows`)

| # | Rule |
|---|---|
| RR1 | Config: `columns: [{ id, key, label, type, required, config }]` (default empty), `minRows` 0, `maxRows` 50 (at most 100), `addLabel` (typed; else `forms.ext.rows.add`). `minRows` above `maxRows`: `maxRows` wins |
| RR2 | Column keys follow the field-name rule and are unique in the block, auto-filled (`col_1`); invalid or repeated shows red and refuses Save (N10). Column types: single-value controls only (`ROW_CELL_TYPES`: Basics' text, number, dropdown, yes/no, date, time; `dateTime`, `unitNumber`, `searchSelect`, `sidePicker`) |
| RR3 | Value: `[{ <columnKey>: value }]`, keys only for cells with a value. Schema: an array of objects with `additionalProperties: true` |
| RR4 | **A row with no value at all isn't in the data**; no row with a value: `undefined`. `false` and `0` are values. The widget keeps its rows and resets them when the value differs from the last it reported (Clear, an expression) |
| RR5 | Shows `max(minRows, 0)` rows at first; with none, an empty hint and the Add button. Add adds a row and focuses its first cell. At `maxRows` Add is disabled |
| RR6 | Remove on each row, at once with no confirmation. Disabled at `minRows`. Move up and down on each row, disabled at the ends. Moving and removing keep each row's values |
| RR7 | `validate`, first error only: fewer rows with a value than `minRows`, `rowsAtLeast`; on a row with a value, a required column empty or a cell failing its control's schema (N7) or `validate`, `rowCell` with the row's number and the column's label |
| RR8 | After Check reports, every invalid cell is outlined. Editing recomputes |
| RR9 | A table; below 600 px one card per row, each cell with its heading. No columns: the fill look shows nothing and it is never required in effect: the editor warns |

## 8. Diagrams and drawing

### 8.1 Drawing (`drawing`)

**Built early: feature 4 builds on this.**

| # | Rule |
|---|---|
| DW1 | Config: `background` (`blank`, default, `bodyFront`, `bodyBack`, `face`, `fundusRight`, `fundusLeft`, `anterior`), `aspect` (blank only, default 1.5, from 0.25 to 4), `colors` (default 4 generic), `penWidth` 6 (1 to 30). Backgrounds are schematic inline SVGs with no text, no network, each with its own aspect |
| DW2 | **Feature 4's seam:** `background` is a string and the widget resolves it through one function (`resolveBackground`); an id it doesn't know draws as blank. Feature 4 adds `custom` there |
| DW3 | Value: `Stroke[]`, `{ c: color, w: width at 1000 px, p: [x0, y0, x1, y1, …] }`, normalized 0 to 1, 3 decimals (the POC's). Schema declares the properties (the design's `omitExtraData` note). No strokes: `undefined` |
| DW4 | `addPoint` clamps to 0..1, rounds, and drops a point equal to the last. One tap makes a dot |
| DW5 | Pointer capture. A second finger during a stroke is ignored. `pointercancel` commits what was drawn. `touch-action: none` on the surface only |
| DW6 | Toolbar: one button per color (named `forms.ext.drawing.color`, `aria-pressed`), Undo (last stroke; the last one leaves `undefined`), Clear (asks first with `useConfirm`). Both disabled when empty |
| DW7 | **The surface never mirrors** (`dir="ltr"`): the same stroke is at the same point in both directions. The toolbar follows the form |
| DW8 | Points are normalized and the surface sizes by aspect, so width changes keep every stroke in place |
| DW9 | Disabled: strokes show, nothing draws |

### 8.2 Numbered pins (`pins`)

| # | Rule |
|---|---|
| PI1 | Config: `background`, `aspect` (as drawing), `maxPins` 30 (1 to 99), `noteRequired` false, `noteMaxLength` 200 |
| PI2 | Value: `[{ x, y, note? }]`, normalized, 3 decimals; the number is the position plus 1, never stored. A blank note: no `note` key. Last pin removed: `undefined` |
| PI3 | A click or tap on the surface adds a pin there and focuses its note. A swipe scrolls the page and adds nothing (adds on `click`; `touch-action: pan-y` on the surface) |
| PI4 | Pins can be dragged (`touch-action: none` on the pin only), clamped to the surface |
| PI5 | Without a pointer: "Add pin" (`forms.ext.pins.add`) puts one at the center; a focused pin moves by arrow keys (1% a press, clamped) and Delete removes it |
| PI6 | Under the surface, one row per pin: the number, the note input, Remove. Removing renumbers those after it, at once |
| PI7 | At `maxPins` a click adds nothing, the Add button is disabled and the hint `forms.ext.pins.full` shows |
| PI8 | `validate`: `noteRequired` and a blank note, `pinNote` with the first such number |
| PI9 | The surface never mirrors; the notes follow the form. Pin markers are 24 px with a 44 px target |

### 8.3 Signature (`signature`)

| # | Rule |
|---|---|
| SG1 | Config: none. Fixed aspect 3, one dark color and width. Reuses drawing's strokes and DW4, DW5, DW7, DW8 |
| SG2 | Value: `Stroke[]`; empty: `undefined`. Shows a "Sign here" hint until the first stroke |
| SG3 | Clear at once, with no confirmation. No Undo, no colors |

## 9. Test cases (area `forms`, `FRM-600` to `FRM-849`)

Draft for T1: the writers copy the rows into the catalog. Levels: `unit` (`logic.ts`), `ui` (widget or editor under MSW), `e2e` (needs the builder merged). Tags `@FRM-nnn @area:forms`.

### Every control

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| FRM-600 | Given each control's `validate`, `compute` and `normalize`, when fed `null`, `0`, `""`, `[]`, `{}`, `"x"`, `NaN`, then none throws | P0 | unit | C2, C3 |
| FRM-601 | Given each control with `config` `{}`, `null` or wrongly typed settings, when its widget, card and `toSchema` run, then none crashes | P0 | ui | C3 |
| FRM-602 | Given each control with a value, when it is emptied the control's own way, then `onChange` gets `undefined`, and a required one fails Check with the required message | P0 | ui | C1 |
| FRM-603 | Given each control disabled with a value, when using it by pointer and keyboard, then the value shows and `onChange` is never called | P1 | ui | C4 |
| FRM-604 | Given each control inside a form, when pressing its inner buttons and Enter in its inputs, then the form isn't submitted | P1 | ui | C5 |
| FRM-605 | Given each control with `hideLabel`, when reading its accessible name, then it has the label | P1 | ui | C7 |
| FRM-606 | Given each control's default config, then it has no `min`, `max`, flag or clinical option, and the paired block no measurement | P0 | unit | C11, D12 |
| FRM-607 | Given the builder, then the palette shows Advanced inputs, Scales and scores, Measurements, Paired and repeating, Diagrams and drawing after Content, closed, with their 26 items; a search for «ضغط» finds Blood pressure | P0 | ui | § 1, D13 |
| FRM-608 | Given the super admin in Arabic, when dropping one control of each category, saving, reopening and pressing Check with them filled, then the data has each control's shape from § 1 | P0 | e2e | § 1, Done when |
| FRM-609 | Given an LTR form in the Arabic UI, when previewing, then the controls aren't mirrored (slider `min` on the left, chips from the left) | P1 | e2e | C8, D18 |
| FRM-610 | Given a saved form with every control, when previewing at 375 px, then no horizontal scroll, no cut text and axe passes, in Arabic and English | P1 | e2e | C12 |
| FRM-611 | Given each control's card in the builder, when clicking and tabbing into it, then nothing inside takes focus or changes | P1 | ui | C13 |
| FRM-612 | Given controls with inner state (a tag's pending text, rows, strokes, a slider), when Clear is pressed, then each is empty | P1 | ui | C16 |
| FRM-613 | Given a control dropped in the Arabic UI, when the UI switches to English, then its default texts stay Arabic and its own buttons turn English | P1 | ui | C9, C10 |
| FRM-614 | Given a group hidden by an expression, when Check runs and an expression reads the model, then its fields and computed parts are absent | P0 | ui | C17 |
| FRM-615 | Given an expression writing a value of the wrong shape to each control, then it shows as empty and Check reports an error | P1 | ui | C2 |
| FRM-616 | Given `min` above `max` (a date, unit number, chips, slider, flag), then the panel warns and Save isn't blocked | P1 | ui | C19 |

### Advanced inputs

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| FRM-620 | Given `min` and `max`, when validating exactly each, then it passes; one minute outside each gives `beforeMin` and `afterMax`; a malformed string gives `invalidValue` | P0 | unit | DT3 |
| FRM-621 | Given the date and time control, when set and cleared, then `"YYYY-MM-DDTHH:mm"` then `undefined` | P0 | ui | DT2 |
| FRM-622 | Given `min` above `max`, when validating, then neither applies | P2 | unit | DT3 |
| FRM-626 | Given a date range, when each DR3 outcome is validated, then the right key, in DR3's order | P0 | unit | DR3 |
| FRM-627 | Given only `from` or only `to` filled and not required, when validating, then `rangeIncomplete` | P0 | unit | DR3 |
| FRM-628 | Given same dates, when `allowSameDay` is on then it passes, off then `rangeSameDay` | P1 | unit | DR3 |
| FRM-629 | Given the control, when one date is filled then the other then both cleared, then `["d",""]`, `["d","d2"]`, `undefined` | P0 | ui | DR2 |
| FRM-630 | Given `2026-02-30`, when validating, then `invalidValue` | P1 | unit | DR3 |
| FRM-634 | Given a duration, when each DU4 outcome is validated, then the right key; 0 passes | P0 | unit | DU4 |
| FRM-635 | Given the control, when an amount and a unit are set, then `[3,"week"]`; when the amount is cleared, then `undefined` | P0 | ui | DU3 |
| FRM-636 | Given no amount, when the unit changes, then `onChange` isn't called and the chosen unit stays shown | P1 | ui | DU3 |
| FRM-637 | Given one unit, then no select shows and the value carries that unit | P1 | ui | DU2 |
| FRM-638 | Given one ticked unit in the editor, when unticking it, then it stays ticked | P1 | ui | DU1 |
| FRM-639 | Given the unit `week` in both languages, then the name is translated and the value stays `week` | P2 | ui | DU2 |
| FRM-642 | Given a number with unit, when typing, then a number is reported and the unit shows at the input's end | P0 | ui | UN1, UN2 |
| FRM-643 | Given `min`, `max` and `integer`, then the schema carries them; `min` above `max`, neither | P0 | unit | UN2 |
| FRM-644 | Given a flag, when the value is below `low`, exactly `low`, between, exactly `high`, above `high`, or empty, then flagged only below and above; `low` above `high`, never | P0 | unit | FL2 |
| FRM-645 | Given a flagged value, then the icon and text show, Check passes and the data has no flag | P0 | ui | FL3 |
| FRM-646 | Given a flag with typed text, then it shows that text instead of the default | P1 | ui | FL3 |
| FRM-647 | Given `٣٧٫٥`, when typed, then 37.5; unreadable text is cleared on blur and the value stays empty | P1 | ui | C14 |
| FRM-650 | Given an untouched slider, then the value is `undefined` and shown `—`; required fails Check | P0 | ui | SL2 |
| FRM-651 | Given an untouched slider, when pressing at `min`, then the value is `min` | P0 | ui | SL3 |
| FRM-652 | Given a value, when the clear button is pressed, then `undefined` and the button goes | P1 | ui | SL4 |
| FRM-653 | Given `min` not below `max`, or `step` not above 0, then the range 0 to 100, step 1 | P1 | unit | SL1 |
| FRM-654 | Given a focused slider, when pressing arrows, Home and End, then the value moves by step and to the ends | P1 | ui | SL5 |
| FRM-655 | Given an RTL form, when previewing, then `min` is on the right, and the thumb is usable at 375 px | P1 | e2e | SL5 |
| FRM-658 | Given a rating, when pressing a star then the same one, then the value then `undefined` | P0 | ui | RA2 |
| FRM-659 | Given `max` 0, 11 or 3.5, then it is clamped to an integer from 1 to 10 | P1 | unit | RA1 |
| FRM-660 | Given a rating and the keyboard, when selecting by arrows, then the value follows | P1 | ui | C6 |
| FRM-661 | Given 10 stars at 375 px, then they wrap and the page doesn't scroll sideways | P2 | e2e | RA3 |
| FRM-664 | Given an option «أشعة», when searching `اشعة`, then it is listed | P0 | ui | SS1 |
| FRM-665 | Given the control, when an option is picked and cleared, then its value then `undefined`; free text can't become a value | P0 | ui | SS2 |
| FRM-666 | Given no options, then the schema is `enum: [""]`, the list says no options, and nothing crashes | P1 | unit | C18 |
| FRM-667 | Given a repeated option, then the first is kept | P2 | unit | C18 |
| FRM-672 | Given chips A, B, C, when pressing C then A, then the value is `[A, C]` | P0 | ui | CH2 |
| FRM-673 | Given `minSelected` 2, when one is selected, then `selectAtLeast`; none and not required passes; none and required is the required error | P0 | unit | CH4 |
| FRM-674 | Given `maxSelected` 2 reached, then the others are disabled and a selected one still toggles | P1 | ui | CH3 |
| FRM-675 | Given a selected chip, then `aria-pressed` is true; off and last, then `undefined` | P1 | ui | CH2 |
| FRM-680 | Given tags, when typing and pressing Enter, then a tag is added and the form isn't submitted | P0 | ui | TG2 |
| FRM-681 | Given `a,b،c` typed or pasted with a new line, then three tags | P0 | ui | TG2 |
| FRM-682 | Given pending text, when leaving the input, then it becomes a tag | P1 | ui | TG2 |
| FRM-683 | Given ` a `, blank, an over-long text and a repeat by folding (أحمد, احمد), then trimmed, ignored, cut, ignored | P0 | unit | TG3 |
| FRM-684 | Given tags and an empty input, when pressing Backspace, then the last is removed; none left, `undefined` | P1 | ui | TG4 |
| FRM-685 | Given `maxTags` reached, then the input is disabled and says so | P1 | ui | TG5 |
| FRM-686 | Given Enter while composing, then nothing is added | P2 | ui | TG2 |
| FRM-690 | Given rich text, when typing and bolding, then the HTML is reported | P0 | ui | RT3 |
| FRM-691 | Given `<p><br></p>`, `<p>   </p>` or `""`, then `isEmptyHtml` is true; text in a tag is false | P0 | unit | RT3 |
| FRM-692 | Given a value with `<script>` and `<img onerror>`, when shown, then nothing runs and no such element is in the editor | P0 | ui | RT4 |
| FRM-693 | Given rich text mounting empty, then `onChange` isn't called | P1 | ui | RT3 |
| FRM-694 | Given a pasted image, then it isn't in the value | P1 | ui | RT2 |
| FRM-695 | Given each toolbar control, then it has an accessible name and axe passes, in both languages | P1 | e2e | RT1 |
| FRM-696 | Given an RTL form, then text starts on the right; an LTR form in the Arabic UI, on the left | P1 | ui | RT5 |

### Scales and scores

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| FRM-700 | Given 0 to 1 by 0.1, then 11 points without float noise, the last 1 | P0 | unit | NS2 |
| FRM-701 | Given 0 to 100 by 1, then 21 points; 1 to 10 by 4, then 1, 5, 9 | P1 | unit | NS2 |
| FRM-702 | Given a value not on the scale, then `invalidValue`; on it, nothing | P0 | unit | NS4 |
| FRM-703 | Given a scale, when pressing a point then the same one, then the value then `undefined` | P0 | ui | NS3 |
| FRM-704 | Given the keyboard, when arrows are pressed, then the selection moves | P1 | ui | NS3 |
| FRM-705 | Given `lowLabel` and `highLabel`, then they show at the start and the end | P1 | ui | NS3 |
| FRM-706 | Given 21 points at 375 px in an RTL form, then they wrap, the lowest first on the right | P1 | e2e | NS3 |
| FRM-707 | Given an invalid range, then 0 to 10 by 1 | P1 | unit | NS2 |
| FRM-710 | Given a labeled scale, when pressing an option then the same one, then its value then `undefined` | P0 | ui | LS2 |
| FRM-711 | Given options, then the schema's `enum` has their values | P1 | unit | LS2 |
| FRM-712 | Given five long options at 375 px, then they stack with no cut text | P1 | e2e | LS3 |
| FRM-713 | Given the default config in Arabic and English, then three generic options in that language | P2 | ui | C10 |
| FRM-716 | Given scores 1 and 2 answered, then 3; 0.1 and 0.2, then 0.3; -1 and 1, then 0; none, `undefined`; a non-finite score, 0 | P0 | unit | SC4 |
| FRM-717 | Given a scored list, when answered, then the data has `<key>_<item>` scores and `<key>_total` flat | P0 | ui | SC2 |
| FRM-718 | Given `required`, when one item is unanswered, then that item errors and the total never does | P0 | ui | SC5 |
| FRM-719 | Given an item with no options, then no field is generated and Check isn't blocked | P1 | unit | SC2 |
| FRM-720 | Given two options with one score, then the editor warns and the first shows as chosen | P1 | ui | SC3 |
| FRM-721 | Given a new item, then it has the last item's options | P1 | ui | SC1 |
| FRM-722 | Given an answer changed or cleared, then the total updates at once; all cleared, `—` | P0 | ui | SC3, SC6 |
| FRM-723 | Given an expression on `model.<key>_total`, when answering, then it sees the new total | P0 | ui | SC6 |
| FRM-724 | Given `showTotal` off, then no display and the total is in the data | P1 | ui | SC5 |
| FRM-725 | Given a scored list at 375 px, then each item stacks with no cut text | P2 | e2e | SC7 |

### Measurements

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| FRM-730 | Given `key` `bp`, then fields `bp_systolic` and `bp_diastolic`, integers, shown as one line with the unit | P0 | ui | BP2 |
| FRM-731 | Given one part filled, not required, then `bothRequired` on the other; 0 counts as filled; both empty passes | P0 | unit | BP3 |
| FRM-732 | Given `required` and both empty, then both error | P1 | ui | BP3 |
| FRM-733 | Given systolic below diastolic, then Check passes | P0 | ui | BP4, D12 |
| FRM-734 | Given a flag on each part, when one crosses it, then only that part shows the flag and Check passes | P0 | ui | BP1, FL3 |
| FRM-735 | Given two blood pressures dropped, then keys `bp_1` and `bp_2`; given a repeated key, then red and Save is refused | P0 | ui | N5, PA3 |
| FRM-736 | Given an RTL form, then `120 / 80` reads left to right | P1 | ui | BP2, C8 |
| FRM-742 | Given 175 cm and 70 kg, then 22.9; a value at a half rounds up | P0 | unit | HW3 |
| FRM-743 | Given a part missing, 0, negative, or a result that isn't finite, then `undefined` | P0 | unit | HW3 |
| FRM-744 | Given height and weight entered, then `<key>_bmi` is shown, read only, in the data, and updates at once | P0 | ui | HW2 |
| FRM-745 | Given `required`, then height and weight are required and BMI never is | P1 | ui | HW4 |
| FRM-746 | Given 0 or a negative, then `mustBePositive` | P1 | unit | HW4 |
| FRM-747 | Given a BMI flag crossed, then the flag shows and no category word | P1 | ui | HW5 |
| FRM-748 | Given an expression on `model.<key>_bmi`, then it sees the value | P0 | ui | N2 |
| FRM-749 | Given height cleared, then `<key>_bmi` leaves the data | P1 | ui | HW3 |
| FRM-752 | Given each shortcut's default, then the label, unit, `integer` and `step` of § 6.3 and nothing else | P0 | unit | § 6.3 |
| FRM-753 | Given a shortcut dropped in each language, then the label is in that language | P1 | ui | C10 |
| FRM-754 | Given a shortcut, when the unit is changed and a flag set, then both work | P1 | ui | § 6.3 |
| FRM-755 | Given a pulse of 72.5, then the integer error | P1 | unit | UN2 |

### Paired and repeating

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| FRM-770 | Given measurements `a`, `b` and sides `right`, `left`, then four fields `a_right` … `b_left`, labeled with the measurement and the side | P0 | unit | PA3 |
| FRM-771 | Given a paired block dropped, then Right and Left in the UI's language and no measurement | P0 | ui | PA2, C11 |
| FRM-772 | Given a filled paired block, then the data is flat and a required cell errors alone | P0 | ui | PA3 |
| FRM-773 | Given each layout, then cells are placed by side and measurement | P1 | ui | PA6 |
| FRM-774 | Given a paired block at 375 px in an RTL form, then cards with headings, the first side first | P1 | e2e | PA6 |
| FRM-775 | Given a third side added and removed, then its fields appear and go | P1 | unit | PA2 |
| FRM-776 | Given a side's label changed, then its data key doesn't | P1 | ui | PA2 |
| FRM-777 | Given a repeated measurement key, or one clashing with another field, then red and Save is refused | P0 | ui | PA3 |
| FRM-778 | Given the type list of a measurement, then every field control but `repeatingRows` | P1 | ui | PA4 |
| FRM-779 | Given a measurement's partial config, then the control's defaults fill the rest | P1 | unit | PA4 |
| FRM-780 | Given a fundus background, then `backgroundForSide` gives it for the first side and the mirror for the second; others unchanged | P1 | unit | PA5 |
| FRM-781 | Given no measurement, then the fill look shows nothing and the builder a hint | P2 | ui | PA6 |
| FRM-785 | Given the picker, when pressing an option then the same one, then its code then `undefined` | P0 | ui | SP2 |
| FRM-786 | Given `allowBoth` off, then two options and the schema without `both` | P1 | unit | SP2 |
| FRM-787 | Given typed labels, then they show and the value stays the code | P1 | ui | SP2 |
| FRM-790 | Given columns, when adding rows and filling them, then an array of objects keyed by column, with only cells that have a value | P0 | ui | RR3 |
| FRM-791 | Given a blank row among filled ones, then it isn't in the data; all blank, `undefined` | P0 | ui | RR4 |
| FRM-792 | Given a non-blank row with a required column empty, then `rowCell` with its number and column; a blank row isn't checked | P0 | unit | RR7 |
| FRM-793 | Given `minRows` 2 and one row with a value, then `rowsAtLeast`; blank rows don't count | P0 | unit | RR7 |
| FRM-794 | Given `maxRows` reached, then Add is disabled; `maxRows` over 100 is 100 | P1 | ui | RR1, RR5 |
| FRM-795 | Given rows, when removing and moving, then each row keeps its values, and the ends' move buttons are disabled | P1 | ui | RR6 |
| FRM-796 | Given `minRows` 2, then two rows at first and Remove disabled at two | P1 | ui | RR5, RR6 |
| FRM-797 | Given a Check with errors, then every invalid cell is outlined, the first error shows and editing recomputes | P1 | ui | RR8 |
| FRM-798 | Given a number column with `max` 5 and 9 typed, then `rowCell` with the mapped message | P0 | ui | RR7, N7 |
| FRM-799 | Given a value replaced from outside, then the rows reset to it | P1 | ui | RR4 |
| FRM-800 | Given rows at 375 px, then cards with headings and no sideways scroll | P1 | e2e | RR9 |
| FRM-801 | Given an invalid or repeated column key, then red and Save is refused | P1 | ui | RR2, N10 |
| FRM-802 | Given the column type list, then only `ROW_CELL_TYPES` | P1 | ui | RR2 |
| FRM-803 | Given Add pressed, then focus is on the new row's first cell | P1 | ui | RR5 |
| FRM-804 | Given a yes/no cell set to false or a number cell 0, then the row counts as having a value | P1 | unit | RR4 |
| FRM-805 | Given `minRows` above `maxRows`, then `maxRows` wins | P2 | unit | RR1 |

### Diagrams and drawing

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| FRM-810 | Given points, then `addPoint` rounds to 3 decimals, clamps to 0..1 and drops a repeat | P0 | unit | DW4 |
| FRM-811 | Given a stroke drawn, then `onChange` gets the earlier strokes plus the new one, with the color and width chosen | P0 | ui | DW3 |
| FRM-812 | Given a stroke in progress, when a second pointer goes down, then it's ignored | P1 | ui | DW5 |
| FRM-813 | Given a stroke in progress, when the pointer is cancelled, then what was drawn is kept | P1 | ui | DW5 |
| FRM-814 | Given strokes, when Undo is pressed down to none, then the last goes each time, then `undefined` | P0 | ui | DW6 |
| FRM-815 | Given strokes, when Clear is pressed, then it asks; confirmed, `undefined`; refused, unchanged | P1 | ui | DW6 |
| FRM-816 | Given a real canvas in the browser, when drawing and pressing Check, then the data has normalized strokes | P0 | e2e | DW3 |
| FRM-817 | Given a phone, when drawing with touch, then the page doesn't scroll and the stroke is kept | P1 | e2e | DW5 |
| FRM-818 | Given an unknown background, an invalid color list, or a pen or aspect out of bounds, then the defaults or the bounds | P1 | unit | C3, DW1, DW2 |
| FRM-819 | Given each of the 7 backgrounds, then its image and aspect, inline with no request | P0 | ui | DW1 |
| FRM-820 | Given the same drag in an RTL and an LTR form, then the same points | P1 | e2e | DW7 |
| FRM-821 | Given a drawing disabled with strokes, then they show and pointers draw nothing | P1 | ui | DW9 |
| FRM-822 | Given strokes, when the width changes, then they repaint in place | P1 | ui | DW8 |
| FRM-823 | Given one tap, then a stroke of one point | P2 | ui | DW4 |
| FRM-825 | Given pins, when clicking the surface, then pin 1 at that point with its note focused | P0 | ui | PI3 |
| FRM-826 | Given a note typed and one left blank, then the first has `note` and the second no key | P0 | ui | PI2 |
| FRM-827 | Given three pins, when the second is removed, then the third is numbered 2 | P0 | ui | PI6 |
| FRM-828 | Given the keyboard, when Add pin is pressed and arrows moved, then a pin at the center, moved by 1% and clamped; Delete removes it | P1 | ui | PI5 |
| FRM-829 | Given a pin dragged past the edge, then it stops at the edge | P1 | ui | PI4 |
| FRM-830 | Given `maxPins` reached, then a click adds nothing, Add is disabled and the hint shows | P1 | ui | PI7 |
| FRM-831 | Given `noteRequired` and pin 2's note blank, then `pinNote` with 2 | P0 | unit | PI8 |
| FRM-832 | Given a phone, then a tap adds a pin and a swipe only scrolls | P1 | e2e | PI3 |
| FRM-833 | Given the last pin removed, then `undefined` | P1 | ui | PI2 |
| FRM-840 | Given a signature, when signing then pressing Clear, then strokes then `undefined`, with no confirmation | P0 | ui | SG2, SG3 |
| FRM-841 | Given a required signature in the browser, when empty then signed, then Check fails then passes | P0 | e2e | SG2, C1 |
| FRM-842 | Given a signature, then the hint shows until the first stroke | P1 | ui | SG2 |
| FRM-843 | Given a phone, when signing with touch, then the stroke is kept and the page doesn't scroll | P1 | e2e | SG1 |
