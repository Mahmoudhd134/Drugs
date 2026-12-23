import type {ReactNode} from "react";
import type {Act} from "../types.ts";

export type PanelProps = {
    open: boolean;
    /** Esc, the close button, and the back button on the phone. */
    onClose: () => void;
    /** Who or what it is about. */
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
