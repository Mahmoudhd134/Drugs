import {cx} from "../cx.ts";

/** What everything pressed in the bars looks like. */
export const IN_BAR = cx(
    "focus-ring items-center justify-center rounded-control transition duration-press ease-in-place",
    "hover:bg-bar-lift hover:text-on-bar-lift active:scale-98",
);
