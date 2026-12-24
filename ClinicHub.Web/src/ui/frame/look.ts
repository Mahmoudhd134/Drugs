import {cx} from "../cx.ts";

/** What everything pressed in the bars looks like. */
export const PRESSED_IN_BAR = cx(
    "focus-ring rounded-control transition duration-press ease-in-place",
    "hover:bg-bar-lift hover:text-on-bar-lift active:scale-98",
);
export const IN_BAR = cx(PRESSED_IN_BAR, "items-center justify-center");
