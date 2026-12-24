import type {ReactNode} from "react";
import type {Act} from "../types.ts";

export type StripProps = {
    /** A short sentence. It wraps on the phone. */
    children: ReactNode;
    act?: Act;
};
export type StripItem = { id: string; text: string; act?: Act };
export type StripsProps = {
    /** One strip for all of them; no strip when there are none. */
    items: readonly StripItem[];
    /** How many are shown on the computer; one on the phone. 3 unless said. */
    most?: number;
    /** What the hidden ones are, with their number: «7 آخرون ينتظرون إجراءً». Pressing it opens them. */
    rest: (count: number) => string;
    onOpenRest: () => void;
};
export type OfflineStripProps = {
    /** What still works, and what a press does now. */
    children: ReactNode;
};
