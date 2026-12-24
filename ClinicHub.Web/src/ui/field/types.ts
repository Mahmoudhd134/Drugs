import type {ReactNode} from "react";
import type {Outcome, Press} from "../types.ts";

/** What every field has. */
export type FieldProps = {
    label: string;
    /** One sentence under the label, before the field. It stays when the error shows. */
    help?: string;
    /** One sentence under the field. The field is then marked as wrong. */
    error?: string;
    /** Writes «(اختياري)» after the label. */
    optional?: boolean;
    /** The value as text, with no field. */
    readOnly?: boolean;
    /** The field was left: the time to check it. */
    onLeave?: () => void;
};

/** For a field that saves by itself, with no button: `records` on it does what it does on a button. */
type Records = {
    /** It records something: with no internet it looks disabled, keeps its value, and a press says why. */
    records?: boolean;
};

export type TextFieldProps = FieldProps & {
    value: string;
    onChange: (value: string) => void;
    /** `phone` brings the phone keyboard, reads left to right, and cleans Arabic digits, spaces and dashes; `pin` hides digits. */
    kind?: "text" | "phone" | "pin";
    /** With `phone`: a text with letters stays in the field, for a page that says what is wrong with it. Without it letters are dropped as they are typed. */
    keepsLetters?: boolean;
    /** Several lines, growing with the text. */
    long?: boolean;
    /** For an answer of a few letters. */
    short?: boolean;
    maxLength?: number;
    /** It saves by itself. With no internet what is typed stays in the field, and it says that it isn't recorded. */
    records?: boolean;
};

export type NumberFieldProps = FieldProps & {
    /** `null`: empty. */
    value: number | null;
    onChange: (value: number | null) => void;
    min?: number;
    max?: number;
    /** Digits after the point; none unless said. */
    decimals?: number;
    /** A word beside the field («سنة»), never typed. */
    unit?: string;
};

/** A number with the currency beside it. */
export type MoneyFieldProps = Omit<NumberFieldProps, "unit">;

export type Option<T extends string | number> = {
    value: T;
    label: string;
    /** The result in words, under the label. */
    note?: string;
};

export type ChoiceFieldProps<T extends string | number> = FieldProps & Records & {
    options: readonly Option<T>[];
    /** `null`: nothing chosen yet. */
    value: T | null;
    onChange: (value: T) => void;
    /** Given, a button beside the choice empties it: the page then sets `null`. */
    onClear?: () => void;
    /** `beside` unless said; `under` for options that are sentences. */
    layout?: "beside" | "under";
};

/** A list that opens, for 6 to 15 options. */
export type SelectFieldProps<T extends string | number> = Omit<ChoiceFieldProps<T>, "layout">;

export type SearchFieldProps<T> = FieldProps & {
    /** What is typed. */
    text: string;
    onTextChange: (text: string) => void;
    /** What was found for the text, best first; `undefined`: still looking. */
    results: readonly T[] | undefined;
    /** A key of a result, its name as text, and how it is shown: for a person the name, the age and what tells them apart. */
    keyOf: (item: T) => string | number;
    nameOf: (item: T) => string;
    show: (item: T) => ReactNode;
    onChoose: (item: T) => void;
    /** The search failed: given, the list says so, and its button «حاول مرة أخرى» does this. */
    onSearchAgain?: Press;
    /** Shown when nothing was found: what was searched, and the next step. */
    nothingFound?: ReactNode;
};

export type SwitchFieldProps = Pick<FieldProps, "label" | "help" | "error"> & {
    on: boolean;
    /** It answers like any act (`Press`). While its promise runs the switch works: it keeps the state it has and takes no press. */
    onChange: (on: boolean) => Outcome | Promise<Outcome>;
    /** The state in words beside the switch («مفتوح», «مقفول»). */
    words?: { on: string; off: string };
    /**
     * The id of whose value it is, when the switch stays on the page while that changes. An act that still runs belongs to the one it
     * was pressed for: the next one shows its own state, and a second press right after the first doesn't turn it.
     */
    subject?: string | number;
} & Records;

export type CheckboxFieldProps = Pick<FieldProps, "label" | "help" | "error"> & {
    checked: boolean;
    onChange: (checked: boolean) => void;
} & Records;

declare const isDay: unique symbol;
/** A real day as `2026-12-24`: no time and no zone. A text becomes one by `dayOf` (days.ts). */
export type Day = string & { readonly [isDay]: true };

export type DateFieldProps = FieldProps & {
    value: Day | null;
    onChange: (value: Day | null) => void;
    /** The near days, as buttons, in order; the rest is behind «يوم آخر». None: the typed date and the calendar at once. */
    near?: readonly Day[];
    min?: Day;
    max?: Day;
    /** Today, from the page: the part doesn't ask the clock. */
    today: Day;
};
