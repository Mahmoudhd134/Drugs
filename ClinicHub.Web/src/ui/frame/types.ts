import type {ReactNode} from "react";
import type {Act, Icon} from "../types.ts";
import type {DoctorCallProps} from "../call/types.ts";
import type {SearchFieldProps} from "../field/types.ts";
import type {MenuItem} from "../menu/types.ts";
import type {ResultMessageProps} from "../result/types.ts";

/** Without `href` it has no page yet: its words are plain text. */
export type Destination = { id: string; label: string; icon: Icon; href?: string };

export type FrameProps = {
    clinic: { name: string; letter: string; logo?: { url: string; isLight: boolean } };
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
    /** The doctor's call: in the bar, above everything. */
    call?: DoctorCallProps;
    /** An OfflineStrip or the return strip. */
    strip?: ReactNode;
    /** The open Panel: on the computer the page narrows beside it. */
    panel?: ReactNode;
    /** On the phone it takes the place of the bottom bar: the main button of a page for one piece of work. */
    mainButton?: ReactNode;
    /** The page brings its own width, sides and look. */
    ownLook?: boolean;
    /** The page: a PageTop, then its content. */
    children: ReactNode;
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
