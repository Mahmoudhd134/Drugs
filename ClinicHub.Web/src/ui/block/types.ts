import type {ReactNode} from "react";
import type {Act, Press} from "../types.ts";

export type EmptyBlockProps = {
    /** `first`: nothing was ever there. `nothingFound`: a search found nothing. `allDone`: all of it is done, so no button. */
    kind: "first" | "nothingFound" | "allDone";
    /** One sentence. For whoever may not start it: whom to ask. What was searched keeps its own direction. */
    text: ReactNode;
    /** What starts it, or the next step. */
    act?: Act;
};
export type ErrorBlockProps = {
    /** What couldn't be shown; a general sentence unless said. Never a code. */
    text?: string;
    /** Asks again. `"notDone"`: it failed again. */
    onTryAgain: Press;
    /** `part` of a page unless said; `page`: the whole of it, under the frame. */
    size?: "part" | "page";
};
