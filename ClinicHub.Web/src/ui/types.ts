import type {LucideIcon} from "lucide-react";

/** An icon of the one set we use (Lucide). */
export type Icon = LucideIcon;

/**
 * How an act ended. Nothing: done. `"notDone"`: it wasn't, and the page told the person; it can be pressed again at once.
 * `"unknown"`: the answer never came, and the page said so. `"opened"`: it did nothing, it only showed something (details, a
 * panel, a window, a menu, another page): its line isn't guarded, and what stands beside it can be pressed at once.
 */
export type Outcome = void | "notDone" | "unknown" | "opened";
/** What saving or changing something can end with. */
export type Done = Exclude<Outcome, "opened">;
/** Done, or it may have been: a second press could do it twice, so its place is guarded. */
export const isActed = (outcome: Outcome) => outcome !== "notDone" && outcome !== "opened";

/**
 * What a press does, in every part. A promise keeps its button working, and deaf to presses, until it ends. An error the page
 * doesn't catch is one nobody expected: it counts as not done and goes to the browser's error reporting.
 */
export type Press = () => Outcome | Promise<Outcome>;

/** A press with its words: a verb and its object. */
export type Act = {
    label: string;
    /** The accessible name where the label stands more than once on a page: it contains the label («أكمل حجز علي حسن»). */
    name?: string;
    onPress: Press;
    /** It records something: with no internet it looks disabled, and a press says why instead of acting. */
    records?: boolean;
};
