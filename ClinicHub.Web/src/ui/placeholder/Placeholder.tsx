import {cx} from "../cx.ts";
import type {PlaceholderProps} from "./types.ts";

type Shape = NonNullable<PlaceholderProps["shape"]>;

/** The room it takes: that of what comes. */
const ROOMS: Record<Shape, string> = {
    text: cx("text-body leading-body"),
    title: cx("text-title leading-tight"),
    field: cx("min-h-control"),
    row: cx("min-h-row-list"),
    block: cx("py-12"),
};
/** What is seen of it. */
const BLOCKS: Record<Shape, string> = {
    text: cx("inset-x-0 inset-y-1 rounded-mark"),
    title: cx("inset-y-1 start-0 w-1/2 rounded-mark"),
    field: cx("inset-0 rounded-field"),
    row: cx("inset-x-0 inset-y-1 rounded-inner"),
    block: cx("inset-0 rounded-inner"),
};

export const Placeholder = ({shape = "text", count = 1}: PlaceholderProps) => (
    <div aria-hidden className={cx("flex w-full flex-col", (shape === "field" || shape === "block") && "gap-3")}>
        {Array.from({length: count}, (_, index) => (
            <div key={index} className={cx("relative", ROOMS[shape])}>
                {/* The height of a line of its type */}
                {(shape === "text" || shape === "title") && "\u00a0"}
                <div className={cx("absolute bg-sunk", BLOCKS[shape])}/>
            </div>
        ))}
    </div>
);
