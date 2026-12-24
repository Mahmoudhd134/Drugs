import type {ReactNode} from "react";
import type {Part} from "./parts.ts";

/**
 * A module's page on a piece of the clinic's screens: a menu item, or a line of the setup page. The list is put together in
 * src/app (partPages.tsx); a piece without a page is plain text.
 */
export type PartPage = {
    part: Part;
    /** Its address in the clinic app, e.g. `/services`; what lies below it is the module's too. */
    path: string;
    element: ReactNode;
};
