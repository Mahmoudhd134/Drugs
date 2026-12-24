import type {ReactNode} from "react";
import type {Act} from "../types.ts";

export type WindowProps = {
    open: boolean;
    /** Esc, the close button, «ليس الآن» and a press outside. It changes nothing. */
    onClose: () => void;
    /** The act and the thing's own name, as a question. */
    title: string;
    /** What happens, what stays, whether it comes back; or up to four fields. */
    children: ReactNode;
    /** The act, by its name. `danger` when it stops, cancels or deletes. */
    act: Act & { danger?: boolean; disabledReason?: string };
    /** Why the act wasn't done, or that nobody knows: above the buttons, read out when it comes. The window stays open. */
    error?: string;
    /** The words of the button that changes nothing; «ليس الآن» unless said. */
    leave?: string;
    /** It can't be taken back: says so above the buttons, and the focus starts on the button that changes nothing. */
    forGood?: boolean;
    /** Something was typed: a press outside doesn't close it. */
    typed?: boolean;
};
