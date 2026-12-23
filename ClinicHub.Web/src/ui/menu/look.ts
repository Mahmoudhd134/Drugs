import {cx} from "../cx.ts";

export const MENU_ITEM = cx(
    "flex min-h-control w-full cursor-pointer items-center gap-3 rounded-mark px-3 py-1 text-body outline-none",
    "transition-colors duration-press ease-in-place data-highlighted:bg-main-soft active:bg-main-soft-strong",
);
