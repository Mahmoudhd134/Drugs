import type {ReactNode} from "react";

export type PlaceholderProps = {
    /** The shape of what comes: a line of text, a title, a field, a line of a list, a block. */
    shape?: "text" | "title" | "field" | "row" | "block";
    /** How many, one under another. */
    count?: number;
};
export type LoadingProps = {
    /** The placeholders, shown after 300 ms; after 2 seconds «جارٍ التحميل» joins them. */
    children: ReactNode;
    /** Called once after 10 seconds: the page shows its error then. */
    onTooLong?: () => void;
};
