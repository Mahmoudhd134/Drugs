/*
 * What one element contributes (design dynamic-forms § 5.4): layout containers, content blocks, and field generators.
 * Adding one: a folder `elements/<type>/` with an `index.ts` exporting `defineElement({...})`, and one line in `registry.ts`.
 */
import type {ComponentType, ReactNode} from "react";
import type {SvgIconProps, SxProps, Theme} from "@mui/material";
import type {ConfigEditorProps} from "../controls/types.ts";
import type {PaletteCategoryId} from "../definition/palette.ts";
import type {ElementNode, FieldNode, FormNode, FormValues, Translate} from "../definition/types.ts";

/** Styles for the box that directly holds a slot's children (a grid, say). */
export type SlotOptions = {
    sx?: SxProps<Theme>;
    /** The children's main direction: decides "before" or "after" on a drop. Default `y` */
    axis?: "x" | "y";
};

export type ElementViewProps<C> = {
    node: ElementNode<C>;
    config: C;
    /** Draws child list `index`: a drop zone in the builder, the real fields in the form */
    slot: (index: number, options?: SlotOptions) => ReactNode;
    /** The fields `fields()` produced, in order */
    generated: FieldNode[];
    /** Draws one generated field: its static look in the builder, the real input in the form */
    field: (field: FieldNode) => ReactNode;
    mode: "builder" | "form";
    /**
     * Form mode: Check found an error inside slot `slot`. An element that can hide a slot (Section, Tabs) keeps every slot
     * mounted and opens this one whenever `nonce` changes. Everything else ignores it.
     */
    reveal?: { slot: number; nonce: number };
};

export type ElementDefinition<C> = {
    /** Stored in saved forms, so it never changes */
    type: string;
    /** `forms.elements.<type>` */
    labelKey: string;
    icon: ComponentType<SvgIconProps>;
    category: PaletteCategoryId;
    /** True for an element that's registered but not offered in the palette */
    paletteHidden?: boolean;
    /** As a control's: sample text from `t`, and `takenNames` so a group's key can start unique (`bp_1`) */
    defaultConfig: (t: Translate, takenNames: ReadonlySet<string>) => C;
    /** Messages that refuse Save, in the UI's language, for a config that can't work. Shown in the panel */
    configErrors?: (config: C, t: Translate) => string[];
    /** Omit when there's nothing to set */
    ConfigEditor?: ComponentType<ConfigEditorProps<C>>;
    View: ComponentType<ElementViewProps<C>>;
    /** Containers: how many child lists this config has. Omit means none */
    slotCount?: (config: C) => number;
    /** Containers: where children go when the count changes. Default: by index, the removed ones' into the last slot left */
    remapSlots?: (previous: C, next: C, slots: FormNode[][]) => FormNode[][];
    /** Generators: fields derived from the config. Not stored as nodes; ids stable for the same config; names flat and final */
    fields?: (node: ElementNode<C>) => FieldNode[];
    /**
     * Generators: computed parts (BMI, a scored total), `{ name: value }` for its generated fields. Runs on each pass before the
     * `model.*` expressions, so they can read it; in the data like any field. Skipped while the element is hidden.
     */
    compute?: (node: ElementNode<C>, model: FormValues) => FormValues;
    /** Generators: a rule across its fields (both or neither, say). Each message lands on field `name`. Skipped while hidden */
    validate?: (node: ElementNode<C>, values: FormValues, t: Translate) => { name: string; message: string }[];
    /** Holds no field and no slot, so "hide on phone or desktop" is safe and offered (design § 5.4) */
    displayOnly?: boolean;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a registry holds many config types; each element is typed inside
export type AnyElement = ElementDefinition<any>;

export const defineElement = <C, >(definition: ElementDefinition<C>) => definition;
