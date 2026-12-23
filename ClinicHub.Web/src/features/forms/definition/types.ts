/*
 * The definition this build reads (design dynamic-forms § 5.2): what the server stores as `definition`. The API's own
 * type (`../types.ts`) stays loose, because the server accepts any object (D4); `read.ts` narrows it to this one.
 * Layout never changes the data's shape: `{ [name]: value }`, flat. Nothing here is translated: it's stored as typed.
 */
import type {FormDirection} from "../types.ts";

export const SCHEMA_VERSION = 1;

/** The address of the root child list in a `SlotRef`. Never a node's id: ids are UUIDs. */
export const ROOT = "root";

/** How a node sits in its parent and how it looks. Only a Box reads `span`, `spanMobile`, `rowSpan` and `alignSelf`. */
export type NodeStyle = {
    /** Grid columns in a Box, 1 to 24 */
    span?: number;
    /** Span when the Box is narrow (default: the full width) */
    spanMobile?: number;
    rowSpan?: number;
    /** Any CSS width: "50%", "220px" */
    width?: string;
    alignSelf?: "stretch" | "start" | "center" | "end";
    margin?: number;
    padding?: number;
    background?: string;
    color?: string;
    /** The border's colour; empty means none */
    border?: string;
    radius?: number;
    fontSize?: number;
    textAlign?: "start" | "center" | "end";
    /** Applied only to an element whose definition says `displayOnly` (design § 5.4); ignored on anything else */
    hideOn?: "mobile" | "desktop";
};

export type NodeBase = {
    /** Stable, never shown: `crypto.randomUUID()`; a generated field's is derived from its element's */
    id: string;
    style?: NodeStyle;
    hidden?: boolean;
    /** Path → JavaScript expression, run in key order (design § 5.6, `expressions.ts`) */
    expressions?: Record<string, string>;
};

export type FieldNode<C = unknown> = NodeBase & {
    kind: "field";
    /** `ControlDefinition.type` */
    type: string;
    /** The key in the data */
    name: string;
    label: string;
    required: boolean;
    hideLabel?: boolean;
    disabled?: boolean;
    config: C;
};

export type ElementNode<C = unknown> = NodeBase & {
    kind: "element";
    /** `ElementDefinition.type` */
    type: string;
    config: C;
    /** One ordered child list per slot; `[]` for an element with no slots */
    slots: FormNode[][];
};

export type FormNode = FieldNode | ElementNode;

export type FormDefinitionV1 = {
    schemaVersion: typeof SCHEMA_VERSION;
    dir: FormDirection;
    nodes: FormNode[];
};

/** A child list: the root (`ownerId` = `ROOT`, `index` 0), or slot `index` of element `ownerId`. */
export type SlotRef = { ownerId: string; index: number };

/** What the form's fields hold: `{ [name]: value }`. */
export type FormValues = Record<string, unknown>;

/** The app's `t`, as pure logic and a registry entry see it. */
export type Translate = (key: string, options?: Record<string, unknown>) => string;
