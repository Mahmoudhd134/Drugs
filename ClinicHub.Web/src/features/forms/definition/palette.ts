/*
 * The palette (design dynamic-forms § 5.3): an ordered list of categories, and each control or element names its own.
 * A new category is one line here and one `forms.palette.<id>` text in each locale. Features 3 and 4 append theirs.
 */
import type {ComponentType} from "react";
import type {SvgIconProps} from "@mui/material";
import type {Translate} from "./types.ts";

export const PALETTE_CATEGORIES = [
    {id: "basics", labelKey: "forms.palette.basics"},
    {id: "layout", labelKey: "forms.palette.layout"},
    {id: "content", labelKey: "forms.palette.content"},
] as const;

export type PaletteCategoryId = (typeof PALETTE_CATEGORIES)[number]["id"];

export type PaletteItem = {
    kind: "field" | "element";
    type: string;
    labelKey: string;
    icon: ComponentType<SvgIconProps>;
    category: PaletteCategoryId;
};

export type PaletteGroup = { id: PaletteCategoryId; labelKey: string; items: PaletteItem[] };

const NOT_BUILT = "dynamic forms: built in T1";

/** Every category in order with its items in registry order (controls, then elements). Empty categories stay in the list. */
export const paletteGroups = (): PaletteGroup[] => {
    throw new Error(NOT_BUILT);
};

/** The app's search text on the screen's side, as `SearchText.Fold` does it: أإآٱ and the dagger alef → ا, ى → ي, ة → ه, ؤ → و, ئ → ي; tatweel and tashkeel dropped; lower case. */
export const foldSearch = (text: string): string => {
    void text;
    throw new Error(NOT_BUILT);
};

/** A term that folds to nothing once spaces are gone doesn't filter. */
export const isSearching = (term: string): boolean => {
    void term;
    throw new Error(NOT_BUILT);
};

/** The groups with at least one item whose label contains the term; every group as it is when not searching. */
export const filterPalette = (groups: PaletteGroup[], term: string, t: Translate): PaletteGroup[] => {
    void groups;
    void term;
    void t;
    throw new Error(NOT_BUILT);
};
