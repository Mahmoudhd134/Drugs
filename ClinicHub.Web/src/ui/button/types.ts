import type {ReactNode, Ref} from "react";
import type {Icon, Press} from "../types.ts";

export type ButtonKind = "main" | "money" | "normal" | "quiet" | "danger";
export type ButtonSize = "normal" | "line" | "big";

export type ButtonProps = {
    /** The label: a verb and its object. It wraps to two lines before anything is cut. */
    children: ReactNode;
    onPress: Press;
    /** `normal` unless said. */
    kind?: ButtonKind;
    /** `normal` unless said; `line`: on a line of a list; `big`: the main button of a window or a phone page. */
    size?: ButtonSize;
    icon?: Icon;
    /** Danger inside the window that explains it: filled. Only with `kind="danger"`. */
    filled?: boolean;
    /** An answer is awaited for a reason the button doesn't know itself. */
    working?: boolean;
    /** Why it can't be pressed now («لم يتغير شيء»): shown beside it and tied to it. It stays reachable. */
    disabledReason?: string;
    /**
     * It records something. While the Frame is offline it looks disabled, takes the press and says why, and `onPress` isn't
     * called. A button that opens or reads something doesn't have it.
     */
    records?: boolean;
    /** The accessible name when the label repeats on lines: it contains the label («أدخل علي حسن، رقم 5»). */
    name?: string;
    /** Takes the width of its place. */
    wide?: boolean;
    ref?: Ref<HTMLButtonElement>;
};

export type IconButtonProps = {
    icon: Icon;
    /** The accessible name, also shown as the tooltip. */
    name: string;
    onPress: Press;
    size?: ButtonSize;
    ref?: Ref<HTMLButtonElement>;
};

export type PressGuardProps = {
    /** A list whose lines hold buttons. */
    children: ReactNode;
};
