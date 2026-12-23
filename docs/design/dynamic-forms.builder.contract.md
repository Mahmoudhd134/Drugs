# Dynamic forms feature 2 (builder): contract

Status: T0. The rules below add precision to [the design](dynamic-forms.md) § 5 and never change it. Business rules: [business (Arabic)](../features/dynamic-forms/business.md). Compiled in `ClinicHub.Web/src/features/forms/` and the locale files. Coders and test writers work from this file and the compiled contract; a rule or contract change goes through the feature session to both sides. Features 3 and 4 build on § 2.

## 1. Files

| Path under `src/features/forms/` | What | Compiled at T0 |
|---|---|---|
| `definition/types.ts` | `FormDefinitionV1`, nodes, `NodeStyle`, `SlotRef`, `FormValues`, `Translate` | Final |
| `definition/palette.ts` | `PALETTE_CATEGORIES`, palette search | Categories final; functions stubbed |
| `definition/read.ts`, `tree.ts`, `nodes.ts`, `buildForm.ts`, `expressions.ts`, `validation.ts`, `style.ts` | Pure logic, § 3, 5, 6 | Signatures, stubbed |
| `controls/types.ts`, `elements/types.ts` | The control and element contract | Final |
| `controls/registry.ts`, `elements/registry.ts` | `CONTROLS`, `getControl`, `ELEMENTS`, `getElement` | Final shape; T1 adds lines |
| `controls/text/`, `elements/box/` | The worked examples | Built |
| `controls/shared/inputs.tsx` | `ConfigText`, `ConfigNumber`, `ConfigSwitch`, `ConfigSelect`, `ConfigList` | Built |
| `components/renderer/` | `FormRenderer`, `useFormScope` | Props final; renderer stubbed |
| `components/{palette,canvas,properties,preview}/` | The builder's panels | T1 |
| `pages/FormsPage.tsx`, `pages/FormBuilderPage.tsx` | The screens, routed | Stubbed |
| `api.ts` | React Query hooks over `/admin/forms` | T1 |

The API's `types.ts` stays as the API contract left it. `FormDefinitionV1` is assignable to its `FormDefinition`.

## 2. Adding a control, an element or a category

- **A control:** a folder `controls/<type>/` with `index.ts` exporting `defineControl<Config>({...})` (`controls/text/` is the model), one import and one line in `controls/registry.ts`, and `forms.controls.<type>` in `en.ts` and `ar.ts`.
- **An element:** the same under `elements/<type>/` (`elements/box/` is the model) with `forms.elements.<type>`.
- **A category:** one line in `PALETTE_CATEGORIES` (`definition/palette.ts`) and `forms.palette.<id>`. Features 3 and 4 append after `content`, in the order of `business.md`'s table.
- `type` is stored in saved forms and never changes. New fields are named `<type>_<n>` (the first free `n`, from 1) and labeled `<label> <n>`.
- Sample text (an option, a tab's name, Right and Left) comes from `defaultConfig(t)`, once, when the node is created. From then on it's the form's own content and isn't translated.
- **Data of any shape** works: every control goes through one RJSF custom field, so the value is whatever `onChange` gives. `toSchema` must declare an object's or an array item's `properties`, or `additionalProperties: true`, or `omitExtraData` empties it.
- **A generated group of flat fields:** an element's `fields(node)` returns `FieldNode`s with stable ids (`<element id>:<key>`), final flat names and any registered control `type`. They take part in the schema, validation, names and data exactly like stored fields. The View draws them with `field(f)`. Nothing is stored for them but the element's config.
- A control's `validate` runs only on a value that isn't empty, and its message comes from `t`, so it's already in the UI's language.
- **A group's computed part:** an element's `compute(node, model)` returns `{ name: value }` for its generated fields. It runs on each pass of `resolveForm`, before the `model.*` expressions, so they can read it; it's in the data and in what expressions read. Skipped while the element is hidden.
- **A group's cross-field rule:** an element's `validate(node, values, t)` returns `{name, message}[]`; each message lands on field `name`. Skipped while the element is hidden.
- **Not in the palette:** `paletteHidden: true` keeps a registered control usable as a generated field's `type` and out of the palette.
- **Config that can't work:** `configErrors(config, t)` on a control or element returns messages that refuse Save, like a bad field name: `configProblems(nodes, t)` lists them, Save shows the first as a toast and selects that node, the panel shows them in red. An unknown type has none.
- **Defaults with context:** `defaultConfig(t, takenNames)`, the form's field names at creation, so a group's key starts unique (`bp_1`).
- **Nested errors:** a Widget gets `errorSchema`, with the messages already through `transformErrors` (`rows.0.note.__errors`). A repeating control draws its cells' errors from it.
- **`hideLabel`:** the field template keeps the label in the document, visually hidden and tied to the input, so a paired cell still has its name.
- **Shared for controls:** `controls/shared/inputs.tsx` (`ConfigText`, `ConfigNumber`, `ConfigSwitch`, `ConfigSelect`, `ConfigList`, which edits an options list), `controls/shared/parseNumber.ts`, `isValidFieldName` (`definition/nodes.ts`), `foldSearch` (`definition/palette.ts`). Options are `string[]`.
- The form's direction reaches a Widget through `useTheme().direction` and `useFormScope().dir`.
- A control's logic with rules sits in a `logic.ts` beside it; add that file to `PURE_LOGIC` (`vite.config.ts`) and `mutate` (`stryker.config.json`). Files, not folders.
- `useFormScope()` gives any View, Widget or editor `{formId: number | null, dir, mode}`. `formId` is null on an unsaved form (feature 4).
- A Widget that opens a popup (a menu, a dialog) uses `useFormScope().dir` for it: portals sit outside the form's direction.
- `elements/*` `displayOnly: true` offers "hide on phone or desktop". Feature 4's image element sets it too.

## 3. Definition

### 3.1 Reading (`read.ts`)

`readDefinition(raw: unknown): FormDefinitionV1 | null`, null meaning "can't open this form". Readable means all of: a plain object, `schemaVersion === 1`, `dir` `ltr` or `rtl`, `nodes` an array, and every node (recursively) a plain object with a non-empty string `id` and `type`, `kind` `field` or `element`, a field having string `name` and `label` and boolean `required`, an element having `slots` an array of arrays. Every id in the tree is unique. Extra keys are kept. A `type` the registry doesn't know is readable (§ 3.3). Reading never changes the object: what isn't touched saves back as it came.

`newDefinition(dir): FormDefinitionV1`: version 1, the given direction, no nodes.

### 3.2 Names (`nodes.ts`)

- `FIELD_NAME = /^[A-Za-z_]\w*$/`, with `\w` ASCII only. Reserved: `__proto__`, `constructor`, `prototype`. Compared exactly (`Text_1` and `text_1` differ).
- `invalidFieldIds(nodes): Set<string>`: the ids of fields whose name is empty, malformed, reserved or used more than once in the form. Both sides of a repeat are invalid. Generated fields and fields inside elements of unknown type count (the kept node still owns its names).
- The name input takes what's typed; it doesn't clean it. A bad name is red in the panel and on its card (a generated field's on its element's), and refuses Save with `forms.fieldNameInvalid`, selecting the first such node in visual order.
- Renaming in the panel carries Preview's value to the new key (`renameValue(values, from, to)`) unless the new key is already in use.

### 3.3 Unknown types

- Builder: a card named `forms.notAvailable` (no children drawn); it can be selected, moved and deleted, and its node, slots and children stay exactly as they were. The panel shows `forms.notAvailable` and nothing to edit.
- Preview: the node is skipped, with everything under it, and **those fields aren't in the schema**, so a required one can't block Check.

### 3.4 Tree (`tree.ts`)

`isField`, `isElement`, `sameSlot(a, b)`, `allFields(nodes)` (visual order; includes generated fields and fields under unknown elements), `formFields(nodes)` (the same, without anything under an unknown element or of an unknown control), `findNode(nodes, id)` → `{node, slot, index} | undefined`, `updateNode(nodes, id, fn)`, `removeNode(nodes, id)`, `insertNode(nodes, slot, index, node)`, `moveNode(nodes, id, slot, index)`, `moveBy(nodes, id, delta: -1 | 1)`, `canMove(nodes, id, delta)`, `isInside(nodes, id, ancestorId)`, `holdsAnything(node)`, `slotPathTo(nodes, fieldName)` → `{ownerId, slot}[]` outermost first.

- All pure and immutable; a node not touched keeps its identity.
- `moveNode` onto itself or into its own descendant returns the same `nodes`. Moving within one list counts the index before removal, as the POC does.
- `moveBy` stays in its list; `canMove` is false at the ends.
- `holdsAnything`: an element with any non-empty slot, or any generated field.

### 3.5 Nodes (`nodes.ts`)

`uid()`, `isValidFieldName(name)`, `newField(type, nodes, t)` (§ 2's name and label), `newElement(type, nodes, t)` (`slots` per `slotCount`), `patchConfig(node, patch)`, `insertionPoint(nodes, selectedId)`, `renameValue`, `configProblems(nodes, t)` → `{id, message}[]` in visual order.

- `patchConfig`: merges the patch. An element whose slot count changed goes through `remapSlots`, else keeps by index and moves the removed slots' children, in order, to the end of the last slot left. Nothing is lost, also when going to zero-slot-count bounds the editor doesn't allow.
- `insertionPoint` (a palette click or Enter): nothing selected or the id not found → end of the root; an element with slots selected → end of its slot 0; anything else → right after it, in its own list. The new node becomes the selected one.

## 4. Controls and elements of this feature

Every control's `id` goes on its first focusable element; groups use `role="radiogroup"` or `group` with `aria-labelledby={labelId}`.

| Type | Category | Config | Value and schema |
|---|---|---|---|
| `text` | basics | `placeholder`, `minLength?`, `maxLength?` | string |
| `textarea` | basics | as `text` + `rows` (2 to 20, default 4) | string |
| `number` | basics | `placeholder`, `min?`, `max?`, `step?`, `integer` | number, or `integer`; `minimum`, `maximum`. `step` is only the input's arrows. Typed text that isn't a number is `undefined` |
| `select` | basics | `options: string[]`, `placeholder` | string; `enum` of the non-empty, distinct options; no `enum` when there are none |
| `radio` | basics | `options`, `row` | as `select` |
| `checkboxes` | basics | `options`, `row`, `minSelected?`, `maxSelected?` | array of strings, `uniqueItems`, `items.enum` as above, `minItems`, `maxItems`; `undefined` when none is chosen |
| `yesno` | basics | `yesLabel`, `noLabel` (from `t`) | boolean by two radios; `undefined` until answered, so required means answered |
| `date` | basics | `min`, `max` (`yyyy-mm-dd` or empty) | string, `format: date`, native input; `validate`: `forms.validation.dateMin`, `dateMax` |
| `time` | basics | `min`, `max` (`HH:mm` or empty) | string, `pattern` for `HH:mm`, native input; `validate`: `forms.validation.timeMin`, `timeMax` |
| `box` | layout | § `elements/box` | 1 slot |
| `section` | layout | `title`, `collapsible`, `startCollapsed` | 1 slot. Collapsed stays mounted. Always open in the builder |
| `columns` | layout | `count` (1 to 6, default 2), `gap`, `collapseOnNarrow` | `count` slots |
| `table` | layout | `rows` (1 to 30, default 2), `cols` (1 to 12, default 3), `colHeaders`, `rowHeaders` (arrays kept to size; all empty means no header) | `rows * cols` slots, row by row. `remapSlots` keeps a child's row and column where they still exist; the rest go to the last cell, in order. Wider than the form: scrolls inside itself |
| `tabs` | layout | `labels: string[]` (1 to 12, default 2); the count input adds or removes at the end | one slot per label. Every panel stays mounted (`hidden`). A tab strip that fits or scrolls |
| `heading` | content | `text`, `level` (1 to 3 → `h3` to `h5`) | none; `displayOnly` |
| `paragraph` | content | `text` (line breaks kept) | none; `displayOnly` |
| `divider` | content | none (no `ConfigEditor`) | none; `displayOnly` |
| `note` | content | `text`, `severity` (`info`, `success`, `warning`, `error`) | none; `displayOnly` |

Style panel (`style.ts`): every node has margin, padding, background, colour, border, radius, font size and text align. A direct child of a Box also has span and phone span (grid), row span, width, align self. **Hide on phone or desktop** shows only on `displayOnly` elements, and `outerSx` ignores `hideOn` on anything else, whatever a saved form or an expression says. Phone is below 600 px of the **form's** width (a container query on the renderer's root), so Preview's device widths show it. Numbers are clamped by the inputs (span 1 to 24, others 0 to 200); text values are used as CSS values with no parsing.

## 5. FormRenderer and Preview

```ts
export type FormRendererHandle = { submit: () => void };
export type FormRendererProps = {
    definition: FormDefinitionV1;   // as saved or drafted: expressions not applied
    title: string;
    values: FormValues;             // everything typed, hidden fields included
    onValuesChange: (values: FormValues) => void;
    onSubmit: (data: FormValues) => void;   // the rules passed: data without hidden or unknown keys
    onInvalid?: (errorCount: number) => void;
    formId?: number | null;
    handleRef?: Ref<FormRendererHandle>;
};
```

Inside `src/features/forms/components/renderer/`. It's the same on the fill screen: the form's own title (an `h2`, the form's name, or nothing when blank) and a submit button `forms.renderer.submit`, with no builder look.

- Each render: `resolveForm(definition, values)` (§ 6), then `buildForm(resolved, t)`, then RJSF (`@rjsf/mui`'s `Form` with `@rjsf/validator-ajv8`): `noHtml5Validate`, `showErrorList={false}`, `omitExtraData`, `transformErrors`, `customValidate`, the layout as the root object template, our field template (the label `htmlFor={id}` with `*` when required, visually hidden with `hideLabel`, the first error as `FormHelperText` in red under the input).
- **Direction (D18):** the renderer and the builder's canvas each wrap the form in `FormDirectionScope dir={dir}`: `dir` on the wrapper, an emotion cache and a theme for that direction, so an LTR form in the Arabic UI isn't mirrored. A `NodeBoundary` (an error boundary) around every node: a View, Widget or Builder that throws, or an expression's result that breaks it, shows `forms.notAvailable` in that node alone.
- **Check:** `FormRendererHandle.submit()`, the same as the submit button. On errors: `slotPathTo` for the first field in visual order, each owner on the path gets a new `reveal {slot, nonce}`, then, after paint, focus `#root_<name>` and scroll to it.
- `transformErrors`: every keyword goes through `forms.validation.<keyword>` with `limit` where it has one; a keyword with no text: `forms.validation.invalid`. `required` lands on the field. An expression that makes a schema invalid (a bad `config.pattern`) must not crash: `buildForm` drops `pattern` if `new RegExp` throws.
- A Check on a form with no fields: no errors, data `{}`.

**Preview tab** (`PreviewPane`): a thin bar, visually apart from the form (a toolbar with its own background and a divider), holding `forms.preview.check`, `forms.preview.clear` and, from 900 px up, the device widths as a toggle group `forms.preview.widths` (`full`, 768, 390: full is the start). Below it the form, at `min(width, 100%)`, centered.

- Check passes: below the form a block `forms.preview.result` with the data as formatted JSON, read only, `dir="ltr"`. Check fails: `forms.preview.hasErrors` there instead.
- Any change of a value removes that block, and so does Clear. Clear also removes the errors and every value.
- Values stay when moving between the Builder and Preview tabs (within the page), and go with the page. Nothing is sent.
- The draft's invalid-name fields are left out of the schema (`formFields` then a filter on `invalidFieldIds`), with `forms.preview.invalidNames` shown in the bar.

## 6. Expressions (`expressions.ts`, D3)

Accepted decision: `new Function("model", "field", "formState", '"use strict"; return (' + expr + ");")`, cached by text.

```ts
export type EvalResult = {ok: true; value: unknown} | {ok: false; error: string};
export const evaluate = (expr: string, model: FormValues, field: unknown, formState: unknown): EvalResult;
export const getPath, setPath;                // dotted; setPath is immutable and refuses any segment of __proto__, constructor, prototype (returns the object as it was)
export const isBindablePath = (path: string, node: FormNode): boolean;
export const resolveForm = (definition: FormDefinitionV1, values: FormValues): ResolvedForm;
export type ResolvedForm = {definition: FormDefinitionV1; model: FormValues; values: FormValues};
export const referencedNames = (expr: string): string[];
export const suggestPaths = (node: FormNode, definition: FormDefinitionV1): string[];
```

- **Paths:** `label`, `required`, `hidden`, `disabled`, `hideLabel` (a field's); `hidden` (an element's); `config.*`, `style.*` (any node); `model.<name>`, with `<name>` of the `FIELD_NAME` shape. Anything else, or a blank path or expression, is skipped. The editor shows `forms.expressions.badPath` beside a path that isn't bindable.
- **`formState`:** `{dir}`. The form's name isn't in the definition.
- **Each pass, in tree order:** a node's expressions run in key order, each seeing the node as the ones before left it. The result is coerced: `required`, `hidden`, `disabled` and `hideLabel` to boolean; `label` to a string when it's a string or number, otherwise the expression is skipped. Others are written as they are. A throw skips that expression only.
- **Hidden nodes:** a node (or anything under an element) with `hidden` true after its expressions is out: it doesn't draw, it isn't in the schema, and none of its expressions, even `model.*`, run.
- **`resolveForm`:** `values` holds everything typed. `model` is `values` without the names of fields hidden now; unknown keys stay readable by expressions. Up to 5 passes: resolve the tree against `model`, write the visible elements' `compute` results into `values` and recompute `model`, run the visible nodes' `model.*` writes into `values` (`NaN` is `undefined`; equal by deep value), recompute `model`; stop on a pass that changes nothing. The result's `definition` is resolved against the final `model`, and its `values` is what Preview keeps, so a hidden field's typed value comes back when it's shown.
- **Check's data** is RJSF's `formData` after `omitExtraData`: computed values of visible fields stay, hidden fields and unknown keys don't.
- **The editor** (the properties panel's Expressions tab) is a list of rows: path (free text with suggestions from `suggestPaths`), expression, remove. Each row shows the live result as JSON against `resolveForm`'s `model` from Preview's current values, the error text in red instead when it fails, and `forms.expressions.unknownField` naming each `referencedNames` entry that's no field of the form. A row with a blank path stays in the panel but is stored only once it has one; two rows with one path: the last typed path replaces the first's row.

## 7. Screens

Below, each quoted key is the accessible name or text; `forms.` is omitted.

### 7.1 Routes and navigation

`ADMIN_NAV_ITEMS` gets `{to: "/admin/forms", labelKey: "admin.nav.forms"}`. Routes under `admin`: `forms`, `forms/new`, `forms/:id`, lazy like the others (RJSF comes only with them). `src/test/pages/AdminRoutes.tsx` mirrors them.

### 7.2 List (`/admin/forms`, `FormsPage`)

`PageHeader` title `list.title`, action `list.new` (a link to `/admin/forms/new`, absent below 900 px); `SearchField` placeholder `list.search`; rows of name (a link to `/admin/forms/:id`), last edited (`useFormatDate`), buttons `list.duplicate` and `list.delete` with `aria-label` `list.duplicateNamed` and `list.deleteNamed`; `ListPagination`. `search` and `page` are in the URL (`page` omitted at 1; changing the search resets it). Empty: `list.empty`, no matches: `list.noMatches`. A page past the end after a delete goes to the last page that exists.

- **Delete:** `useConfirm` destructive, title `deleteConfirm`. Success: toast `deleted`, list refreshed. `notFound`: toast `notFound`, list refreshed.
- **Duplicate:** one at a time (`useSingleFlight`; the row's button shows busy). Reads the form, POSTs its definition as read, untouched, with `copyName` cut to 256 UTF-16 units without leaving half a surrogate pair. `copyName` has no bidi marks, since it's stored. Success: toast `duplicated`, list refreshed. `notFound`: toast `notFound`, list refreshed. Works on a form this build can't read.

### 7.3 Builder (`FormBuilderPage`, on `/new` and `/:id`)

A loading state, then one of: `forms.notFound` (with `back` to the list), `cantOpen` (Delete only, Save absent), or the editor. The first two are `Alert`s with `PageHeader`.

**Top bar:** `BackButton` to the list; name input `name` (required, `maxLength` 256, red with `errors.nameRequired` when Save finds it blank); tabs `tabs.builder` and `tabs.preview` (`role="tab"`; on `/new` too); `save`, disabled when the form exists and nothing changed, and busy while saving. Three panels below it: palette (start side), canvas, properties (end side), each scrolling by itself.

**Palette:** a region `palette.region`; `SearchField` placeholder `palette.search`; an MUI `Accordion` per category (its summary button is the category's name), several open at once. On opening only `basics` is open. Items: a button named by the item's label, draggable, Enter or click adds it (§ 3.5). While a search is on (`isSearching`): the matching groups are open and the others gone, opening or closing is ignored for restoring, and clearing restores the accordion as it was. No match: `palette.noMatches`.

**Canvas:** a region `canvas.region` with a surface in the form's direction; an empty root says `canvas.empty`; an empty slot says `canvas.slotEmpty`. Each node's card: a drag handle `node.drag`, a button `node.select` with the node's label (for an element, its palette label) as `{{label}}`, `aria-pressed` when selected, then the node's look (`Builder`, or the element's View with drop zones). On the selected card only: `node.moveUp`, `node.moveDown` (disabled when `canMove` is false), `node.delete`. A click on the surface or Escape deselects. A drop line shows the place while dragging (mirrored for an RTL form). Dropping a node into itself is ignored.

**Delete:** a field or empty container at once; a container with `holdsAnything` asks `node.deleteConfirm` (destructive) first. Selection is cleared.

**Properties:** a region `props.region`.
- Nothing selected: `props.form` with direction `props.dir` (`props.dirRtl`, `props.dirLtr`).
- A field: tabs `props.tabGeneral`, `props.tabStyle`, `props.tabExpressions`. General: `props.name` (`props.nameHelp`, red with `fieldNameInvalid` when it's bad), `props.label`, `props.required`, `props.hideLabel`, `props.disabled`, `props.hidden`, then the control's `ConfigEditor`.
- An element: the same tabs. General: `props.hidden`, then its `ConfigEditor`.

**Saving:** the name is trimmed; blank → the red message and no request. `invalidFieldIds` not empty → `fieldNameInvalid` (toast) and no request. `configProblems` not empty → its first message (toast), that node selected, and no request. Success: toast `saved`. The first Save puts the saved state in place, then `navigate("/admin/forms/:id", {replace: true})`, so the guard stays silent and the draft, selection and tab stay. A failure keeps the draft dirty: `nameRequired`, `nameInvalid`, `nameTooLong` appear on the name input, anything else as the app's toast (`getErrorMessage`), and `notFound` as toast `notFound` and the not-found state, with the guard released. One save at a time (`useSingleFlight`).

**Unsaved-changes guard:** `src/features/printTemplates/{useUnsavedGuard.ts,unsavedGuard.ts,unsavedGuard.test.ts}` move to `src/hooks/useUnsavedGuard.ts` and `src/utils/unsavedGuard.ts` (+ test), `useUnsavedGuard(dirty, {title, confirmText})`. Print templates pass their own existing texts, and `PURE_LOGIC` and the StrykerJS list follow the move. Forms pass `unsavedMessage` and `leave`. Dirty means the name (trimmed) or the definition differs from the saved one; a brand new form is dirty once anything was changed. Duplicate paths don't matter.

**Below 900 px:** `/new` shows only the `Alert` `desktopOnly`; `/:id` shows `desktopOnly` as an `Alert`, then Preview of the **saved** form (the bar without device widths). The page's draft state is above this switch, so narrowing a window loses nothing.

## 8. i18n

All in `en.ts` and `ar.ts`, under `forms` unless shown. Compiled in the locale files; the tables of [§ 5.5 and § 5.1 of the design](dynamic-forms.md) and `business.md`'s messages are honored there, verbatim where given. `forms.notFound` is the module's own, as the generic `errors.notFound` is worded differently. Each locale's `forms.controls.*`, `forms.elements.*` and `forms.palette.*` are complete for this feature; features 3 and 4 add theirs.

## 9. Open

The depth question (ASP.NET's 32 levels) is with the user, through the orchestrator. Nothing is built for it until answered.
