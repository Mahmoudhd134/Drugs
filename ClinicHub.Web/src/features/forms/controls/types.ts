/*
 * What one control contributes (design dynamic-forms § 5.4). Adding a control: a folder `controls/<type>/` with an
 * `index.ts` exporting `defineControl({...})`, and one line in `registry.ts`. A category: one line in
 * `definition/palette.ts` and its `forms.palette.<id>` text in both locales. Contract: dynamic-forms.builder.contract.md § 2.
 */
import type {ComponentType} from "react";
import type {SvgIconProps} from "@mui/material";
import type {ErrorSchema, RJSFSchema} from "@rjsf/utils";
import type {PaletteCategoryId} from "../definition/palette.ts";
import type {FieldNode, FormNode, FormValues, Translate} from "../definition/types.ts";

/** The settings a control or an element adds to the properties panel. `onChange` merges a patch into `config`. */
export type ConfigEditorProps<C> = {
    config: C;
    onChange: (patch: Partial<C>) => void;
    node: FormNode;
};

/** The static look of the field inside the builder's card. No state and no input focus. */
export type BuilderProps<C> = {
    field: FieldNode<C>;
};

/**
 * The real input, on MUI. Any value shape: string, number, boolean, array, object. (Every control goes through one RJSF
 * custom field, so RJSF's object and array fields never draw it and `omitExtraData` still reads `toSchema`.)
 */
export type ControlWidgetProps<C> = {
    /** Goes on the first focusable element: Check moves the focus to `#id` */
    id: string;
    /** The visible (or, with `hideLabel`, visually hidden) label's id, for a group's `aria-labelledby` */
    labelId: string;
    label: string;
    value: unknown;
    /** `undefined` for "empty", so a required field is refused */
    onChange: (value: unknown) => void;
    onBlur: () => void;
    disabled: boolean;
    required: boolean;
    /** Whether this field has an error now */
    invalid: boolean;
    /** The errors under this field, for a control whose value has parts (`rows.0.note`) */
    errorSchema?: ErrorSchema;
    config: C;
};

export type ControlDefinition<C> = {
    /** Stored in saved forms, so it never changes. `^[A-Za-z]\w*$`: new fields are named `<type>_<n>` */
    type: string;
    /** The palette's label, and the start of a new field's label: `forms.controls.<type>` */
    labelKey: string;
    icon: ComponentType<SvgIconProps>;
    category: PaletteCategoryId;
    /** True for a control that's only a generated field's `type` (a read-only total, say): registered but not in the palette */
    paletteHidden?: boolean;
    /** Sample text comes from `t`, once, when the node is created. It's the form's content from then on. `takenNames`: the form's field names */
    defaultConfig: (t: Translate, takenNames: ReadonlySet<string>) => C;
    /** Messages that refuse Save, in the UI's language, for a config that can't work (repeated column keys, say). Shown in the panel */
    configErrors?: (config: C, t: Translate) => string[];
    ConfigEditor: ComponentType<ConfigEditorProps<C>>;
    Builder: ComponentType<BuilderProps<C>>;
    Widget: ComponentType<ControlWidgetProps<C>>;
    /**
     * The field's JSON Schema: validation and the data's shape. `required` is `buildForm`'s. An `object` or an array's item
     * must declare its `properties` or `additionalProperties: true`, or `omitExtraData` empties it.
     */
    toSchema: (field: FieldNode<C>) => RJSFSchema;
    /** A rule JSON Schema can't state. Runs only on a value that isn't empty; returns the message in the UI's language */
    validate?: (value: unknown, field: FieldNode<C>, t: Translate, values: FormValues) => string | undefined;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a registry holds many config types; each control is typed inside
export type AnyControl = ControlDefinition<any>;

export const defineControl = <C, >(definition: ControlDefinition<C>) => definition;

/** Drops the undefined keys, so a schema stays clean. */
export const compact = <T extends object>(value: T) =>
    Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
