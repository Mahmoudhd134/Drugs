import {cx} from "../cx.ts";

/** An item without its colour under the pointer: no two classes may say the same thing. */
export const ITEM = cx(
    "flex min-h-control w-full cursor-pointer items-center gap-3 rounded-mark px-3 py-1 text-body outline-none",
    "transition-colors duration-press ease-in-place",
);
export const ITEM_TINT = cx("not-active:data-highlighted:bg-main-soft active:bg-main-soft-strong");
export const MENU_ITEM = cx(ITEM, ITEM_TINT);
