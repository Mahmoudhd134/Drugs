import {type Ref, useRef} from "react";
import {Menu as Base} from "@base-ui/react/menu";
import {Flag, Lock, Menu as MenuIcon} from "lucide-react";
import {useTranslation} from "react-i18next";
import {cx} from "../cx.ts";
import {ignoreHeld} from "../root/heldKey.ts";
import {MENU_ITEM} from "../menu/look.ts";
import {MenuItems} from "../menu/MenuItems.tsx";
import {OpenMenu} from "../menu/OpenMenu.tsx";
import {useTakenPlace} from "../root/useTakenPlace.ts";
import {Words} from "../text/Words.tsx";
import {PRESSED_IN_BAR} from "./look.ts";
import {followInside, isPlainPress} from "./pressed.ts";
import type {Destination, FrameProps} from "./types.ts";

const MOST = 4;
/** Icons on one line, whether the words under them take one row or two. */
const SPOT = cx("flex min-h-bottom-bar w-full flex-col items-center justify-start gap-1 px-1 py-2 text-center text-support");
const PLACE = cx(PRESSED_IN_BAR, SPOT);
const OPEN = cx("bg-bar-lift font-strong text-on-bar-lift");

type PlaceLinkProps = { destination: Destination & { href: string }; isCurrent: boolean; onNavigate: FrameProps["onNavigate"] };

const PlaceLink = ({destination: {label, icon: Icon, href}, isCurrent, onNavigate}: PlaceLinkProps) => {
    const own = useRef<HTMLAnchorElement>(null);
    // A page with a main button takes the bar away
    useTakenPlace(own);
    return (
        <a
            ref={own}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            onKeyDown={ignoreHeld}
            onClick={event => followInside(event, href, onNavigate)}
            className={cx(PLACE, isCurrent ? OPEN : "font-label")}
        >
            <Icon className="size-icon" aria-hidden/>
            <span className="max-w-full"><Words>{label}</Words></span>
        </a>
    );
};

type BottomBarProps = Pick<FrameProps, "destinations" | "current" | "onNavigate" | "person" | "account" | "onLock" | "onReport"> & {
    /** The on-screen keyboard is open. The place stays, so the page doesn't change its height. */
    isHidden: boolean;
    ref: Ref<HTMLDivElement>;
};

/** The phone's and the tablet's destinations. */
export const BottomBar = ({destinations, current, onNavigate, person, account = [], onLock, onReport, isHidden, ref}: BottomBarProps) => {
    const {t} = useTranslation();
    const rest = destinations.slice(MOST);
    return (
        <div
            ref={ref}
            className={cx(
                "sticky bottom-0 z-sticky shrink-0 bg-bar text-on-bar [--ring:var(--bar-focus)] group-has-[[data-panel=open]]/frame:invisible computer:hidden",
                isHidden && "invisible",
            )}
        >
            <nav aria-label={t("ui.mainMenu")}>
                <ul className="mx-auto flex max-w-form items-stretch gap-1 px-1">
                    {destinations.slice(0, MOST).map(({id, label, icon: Icon, href}) => (
                        <li key={id} className="flex min-w-min flex-1">
                            {href === undefined ? (
                                <div className={cx(SPOT, "text-on-bar-soft")}>
                                    <Icon className="size-icon" aria-hidden/>
                                    <span className="max-w-full"><Words>{label}</Words></span>
                                </div>
                            ) : <PlaceLink destination={{id, label, icon: Icon, href}} isCurrent={id === current} onNavigate={onNavigate}/>}
                        </li>
                    ))}
                    <li className="flex min-w-min flex-1">
                        <OpenMenu
                            side="top"
                            trigger={isWorking => (
                                <button type="button" aria-busy={isWorking || undefined} className={cx(PLACE, rest.some(({id}) => id === current) ? OPEN : "font-label")}>
                                    <MenuIcon className="size-icon" aria-hidden/>
                                    <span className="max-w-full">{t("ui.more")}</span>
                                </button>
                            )}
                        >
                            {(choose, isRunning) => (
                                <>
                                    {rest.map(({id, label, icon: Icon, href}) => href === undefined ? (
                                        <div key={id} className="flex min-h-control items-center gap-3 px-3 py-1 text-ink-soft">
                                            <Icon className="size-icon" aria-hidden/>
                                            <span className="min-w-0 wrap-break-word"><Words>{label}</Words></span>
                                        </div>
                                    ) : (
                                        <Base.LinkItem
                                            key={id}
                                            href={href}
                                            aria-current={id === current ? "page" : undefined}
                                            onClick={event => {
                                                if (!isPlainPress(event)) return;
                                                event.preventDefault();
                                                choose(id, () => {
                                                    onNavigate(href);
                                                    return "opened";
                                                });
                                            }}
                                            className={cx(MENU_ITEM, id === current && "font-strong")}
                                        >
                                            <Icon className="size-icon text-main-ink" aria-hidden/>
                                            <span className="min-w-0 wrap-break-word"><Words>{label}</Words></span>
                                        </Base.LinkItem>
                                    ))}
                                    {onReport && (
                                        <Base.Item closeOnClick={false} onClick={() => choose("report", onReport)} className={MENU_ITEM}>
                                            <Flag className="size-icon text-main-ink" aria-hidden/>
                                            {t("ui.problemOrRequest")}
                                        </Base.Item>
                                    )}
                                    <Base.Separator className="mx-3 my-1 h-edge-width bg-line"/>
                                    <Base.Group>
                                        <Base.GroupLabel className="px-3 pt-1 text-support text-ink-soft"><Words>{person}</Words></Base.GroupLabel>
                                        <MenuItems items={account} choose={choose} isRunning={isRunning}/>
                                        {onLock && (
                                            <Base.Item closeOnClick={false} onClick={() => choose("lock", onLock)} className={MENU_ITEM}>
                                                <Lock className="size-icon text-main-ink" aria-hidden/>
                                                {t("ui.lockOrSwitch")}
                                            </Base.Item>
                                        )}
                                    </Base.Group>
                                </>
                            )}
                        </OpenMenu>
                    </li>
                </ul>
            </nav>
        </div>
    );
};
