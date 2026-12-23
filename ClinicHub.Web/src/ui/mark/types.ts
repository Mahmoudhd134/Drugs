import type {Icon} from "../types.ts";

/** `plain`: needs nobody, text alone. `quiet`: matters, with no meaning colour. The rest are the meaning colours. */
export type MarkTone = "plain" | "quiet" | "paid" | "owed" | "danger" | "caller";
export type StateMarkProps = {
    /** The state's word: the same everywhere for the same state. */
    children: string;
    tone?: MarkTone;
    /** `quiet` and `danger` always have one. */
    icon?: Icon;
};
