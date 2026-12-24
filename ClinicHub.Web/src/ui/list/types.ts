import type {ReactNode} from "react";
import type {MenuProps} from "../menu/types.ts";
import type {Act, Press} from "../types.ts";

export type ListProps = {
    /** What the list holds, for a screen reader; the heading over it says the same. */
    label: string;
    /** Its `Line`s. Whether there are none, or none could be read, is the page's to say (`EmptyBlock`, `ErrorBlock`). */
    children: ReactNode;
    /** It is read again: the lines stay as they are, and can be used. */
    busy?: boolean;
    /** Lines that aren't shown yet: how many of how many, and what adds the next ones. */
    more?: { shown: number; total: number; onMore: Press };
};
export type LineProps = {
    /** Who or what the line is about: the focus stays with it when the lines around it change. The line's `key` is the same. */
    id: string | number;
    /** The name, whole. When the line opens something it is the button or the link. */
    name: string;
    /** Before the name: the number in the queue, a file's kind. */
    mark?: ReactNode;
    /** What is read beside the name, each in its own column on a wide screen: four at most. One that is missing on this line keeps its place as `null`. */
    facts?: readonly ReactNode[];
    /** What it is in now, as a `Mark`. */
    state?: ReactNode;
    /** Why it is so, or what is missing. */
    reason?: string;
    /** The one act of the line. */
    act?: Act;
    /** The line's other acts. */
    menu?: MenuProps["items"];
    /**
     * Where a press on the line leads: a page, or something shown beside the list. Without it the line opens nothing. A plain press on a
     * page's link calls `onNavigate`; with Ctrl, or without `onNavigate`, it is the browser's.
     */
    open?: { href: string; onNavigate?: (href: string) => void } | { onPress: Press };
    /** What it opens is on the screen now. One line at a time. */
    isOpen?: boolean;
};
