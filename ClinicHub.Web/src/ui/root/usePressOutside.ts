import {useState} from "react";
import {cx} from "../cx.ts";

/**
 * For what opens over the page without stopping it (a menu, a list): a press outside only closes it and never reaches what
 * lies there. The part draws the library's `Backdrop` with `layerClassName` and tells every change of open.
 */
export const usePressOutside = () => {
    // "pressed": closed by a press outside. While it leaves, that press may still be on its way to the page
    const [state, setState] = useState<"open" | "pressed" | "gone">("gone");
    return {
        layerClassName: cx("fixed inset-0 z-dialog", state === "gone" && "pointer-events-none"),
        tell: (isOpen: boolean, reason?: string) => setState(isOpen ? "open" : reason === "outside-press" ? "pressed" : "gone"),
    };
};
