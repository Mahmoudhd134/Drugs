import type {ReactNode} from "react";
import type {ButtonProps} from "../button/types.ts";
import type {Act, Icon} from "../types.ts";
import type {DoctorCallProps} from "../call/types.ts";
import type {SearchFieldProps} from "../field/types.ts";
import type {MarkProps} from "../logo/types.ts";
import type {MenuItem} from "../menu/types.ts";
import type {ResultMessageProps} from "../result/types.ts";

/** Without `href` it has no page yet: its words are plain text. */
export type Destination = { id: string; label: string; icon: Icon; href?: string };

export type FrameProps = {
    clinic: MarkProps;
    /** The person's destinations, in order. The phone's bottom bar shows the first 4, the rest are in «المزيد». */
    destinations: readonly Destination[];
    /** The id of the open one. */
    current?: string;
    /** A plain press on a destination; a press that opens a new tab stays the browser's. */
    onNavigate: (href: string) => void;
    /** The bar's one search: a BarSearch. None for who may not see patients. */
    search?: ReactNode;
    bell?: BellProps;
    person: string;
    /** What the person's name opens (the language, leaving). None: the name is plain text. */
    account?: readonly MenuItem[];
    /** «اقفل أو بدّل» and «مشكلة أو طلب»: not there without what they do. */
    onLock?: Act["onPress"];
    onReport?: Act["onPress"];
    /** The doctor's call: in the bar, above everything. `"loading"`: nobody answered yet whether there is one. */
    call?: DoctorCallProps | "loading";
    /** There is no internet: what still works, and what a press does now. It stays under the bar; `records` buttons say why they don't act. */
    offline?: string;
    /** The open page brings its own width, sides and look. */
    ownLook?: boolean;
    /** The open page: a PageTop, then its content. Its Panel, MainButton and ReturnStrip stand anywhere in it. */
    children: ReactNode;
};
/** The main button of a page for one piece of work. On the phone it takes the place of the bottom bar. */
export type MainButtonProps = Omit<ButtonProps, "kind" | "size" | "filled" | "wide"> & {
    /** `main` unless said. */
    kind?: "main" | "money";
    /** The button after it that changes nothing: «ليس الآن». */
    leave?: Act;
    /** The width of the page over it, for its start side on the computer: `list` unless said, `form` under a page as wide as a form. */
    width?: "list" | "form";
    /** How many fields were wrong when it was pressed: said in its line, and read out when it comes. None, or 0: nothing. */
    problems?: number;
};
export type BellProps = {
    /** What waits for a reply. No badge at zero. */
    count: number;
    onPress: Act["onPress"];
};
export type BarSearchProps<T> = Omit<SearchFieldProps<T>, "help" | "error" | "optional" | "readOnly">;
export type BackButtonProps = {
    /** The word of where it goes: «الموظفون». */
    children: string;
    href: string;
    onNavigate: (href: string) => void;
};
export type PageTopProps = ({ title: string; back?: never } | { title?: never; back: BackButtonProps }) & {
    /** One short line of facts. */
    facts?: string;
    /** The page's own button, which stays at every size, and its «خيارات أكثر». */
    actions?: ReactNode;
    /** In place of the title and the facts, and always on the screen. */
    result?: ResultMessageProps;
};
