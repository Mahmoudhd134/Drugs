import type {ReactNode} from "react";
import type {Act} from "../types.ts";

export type PanelProps = {
    open: boolean;
    /** Esc, the close button, and the back button on the phone. */
    onClose: () => void;
    /**
     * The id of who or what it is about. Another one while it is open: the panel starts again at its top, with the focus as
     * when it opened, and closing returns to what opened this one.
     */
    subject: string | number;
    /** The words for it: the person's name. */
    title: string;
    children: ReactNode;
    /** The panel's own buttons: they stay at its bottom while the rest scrolls. */
    buttons?: ReactNode;
    /** The panel that was open before: «ارجع إلى نعمة», the first button. */
    returnTo?: Act;
    /** The panel of the person on the phone: the caller's tint behind the heading. */
    caller?: boolean;
    /** The first field takes the focus unless the panel has none: then its title. */
    hasFields?: boolean;
};
