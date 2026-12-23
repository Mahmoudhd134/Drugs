import {cx} from "../cx.ts";

/** A place to write or to open a list from. */
export const box = cx("outlined min-h-control w-full min-w-0 rounded-field border-edge bg-surface px-3 py-1 text-start transition-colors duration-press hover:border-main-edge focus-ring aria-invalid:border-danger");

/** The list under a field. */
export const list = cx("field-list flex flex-col overflow-y-auto overscroll-contain rounded-inner outlined border-line bg-surface p-1 shadow-panel outline-none enter-fade");

/** One line of that list. */
export const listLine = cx("flex min-h-control cursor-pointer items-center gap-2 rounded-mark px-3 py-1 outline-none hover:bg-main-soft data-highlighted:bg-main-soft");
