import {type FocusEvent, type MouseEvent, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState} from "react";
import {flushSync} from "react-dom";
import {Flag, Lock} from "lucide-react";
import {useTranslation} from "react-i18next";
import {DoctorCall} from "../call/DoctorCall.tsx";
import type {DoctorCallProps} from "../call/types.ts";
import {cx} from "../cx.ts";
import {OfflineContext} from "../root/offline.ts";
import {SCREEN_TOP, underScreenTop} from "../root/screenTop.ts";
import {useKeyboard} from "../root/useKeyboard.ts";
import {OfflineStrip} from "../strip/OfflineStrip.tsx";
import {Words} from "../text/Words.tsx";
import {BarButton} from "./BarButton.tsx";
import {hasRoomForWords, roomForCall} from "./barRow.ts";
import {Bell} from "./Bell.tsx";
import {BottomBar} from "./BottomBar.tsx";
import {ClinicMark} from "./ClinicMark.tsx";
import {Destinations} from "./Destinations.tsx";
import {PersonMenu} from "./PersonMenu.tsx";
import {FrameContext, type PanelPlace, type PlaceName} from "./place.ts";
import type {FrameProps} from "./types.ts";
import {useBehind} from "./useBehind.ts";
import {useCallFocus} from "./useCallFocus.ts";
import {useFrameEnd} from "./useFrameEnd.ts";
import {useKeptClear} from "./useKeptClear.ts";
import {useRoom} from "./useRoom.ts";

/** The heights of what stays on the screen, and what the bar has room for. */
type Sizes = {
    bar: number;
    /** The bar's with no call: what the call replaces may be the tallest in it, and the bar stays as high. */
    rest: number;
    call: number; strip: number; bottom: number; returnStrip: number;
    /** The search field has no room: an icon. */
    isTight: boolean;
    /** Nor have the words of the buttons at the bar's end. */
    areIcons: boolean;
    /** No room for the call beside the destinations: it lies under the bar. */
    isUnder: boolean;
};
const UNKNOWN: Sizes = {bar: 0, rest: 0, call: 0, strip: 0, bottom: 0, returnStrip: 0, isTight: false, areIcons: false, isUnder: false};

const NO_CALL: DoctorCallProps = {call: null, act: {label: "", onPress: () => undefined}, onNoReply: () => undefined};

/** The search field is worth showing from this part of its full width on. */
const LEAST_SEARCH = .6;
/** The call stands in the bar with this part of the search's width; its two buttons need it. */
const LEAST_CALL = .8;

const heightOf = (element: HTMLElement | null) => Math.ceil(element?.getBoundingClientRect().height ?? 0);

export const Frame = ({
    clinic, destinations, current, onNavigate, search, bell, person, account, onLock, onReport, call: givenCall, offline, ownLook, children,
}: FrameProps) => {
    const {t} = useTranslation();
    const contentId = useId();
    const keyboard = useKeyboard();
    const frame = useRef<HTMLDivElement>(null);
    const bar = useRef<HTMLElement>(null);
    const barRow = useRef<HTMLDivElement>(null);
    const barEnd = useRef<HTMLDivElement>(null);
    /** It had the focus as it changed its place in the page. */
    const isEndFocused = useRef(false);
    const callBox = useRef<HTMLDivElement>(null);
    const searchBox = useRef<HTMLDivElement>(null);
    const room = useRef<HTMLDivElement>(null);
    const page = useRef<HTMLElement>(null);
    const content = useRef<HTMLDivElement>(null);
    const offlineBox = useRef<HTMLDivElement>(null);
    const bottom = useRef<HTMLDivElement>(null);

    // Kept as state: what stands in a place is drawn when the place is there
    const [panelBox, setPanelBox] = useState<HTMLElement | null>(null);
    const [mainBox, setMainBox] = useState<HTMLElement | null>(null);
    const [stripBox, setStripBox] = useState<HTMLElement | null>(null);
    const [standing, setStandings] = useState<Record<PlaceName, number>>({panel: 0, mainButton: 0, strip: 0});
    const setStanding = useCallback((name: PlaceName, change: 1 | -1) => setStandings(was => ({...was, [name]: was[name] + change})), []);

    const [sizes, setSizes] = useState(UNKNOWN);
    const [panelPlace, setPanel] = useState<PanelPlace | null>(null);
    const [result, setResult] = useState(0);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isTyping, setIsTyping] = useState(false);

    const [hasLock, hasReport] = [Boolean(onLock), Boolean(onReport)];
    const [isOffline, hasSearch, hasStrip, hasMainButton] = [Boolean(offline), Boolean(search), standing.strip > 0, standing.mainButton > 0];
    const call = givenCall === "loading" ? undefined : givenCall;
    const callId = call?.call?.id;
    const isCalled = callId !== undefined;
    const isSearchTight = (isCalled || sizes.isTight) && !isTyping;

    const sizeOf = (name: "--width-search" | "--control") => parseFloat(getComputedStyle(frame.current!).getPropertyValue(name));

    const measure = useRef(() => undefined as void);
    useLayoutEffect(() => {
        measure.current = () => {
            if (!bar.current) return;
            const barBox = bar.current.getBoundingClientRect();
            const callEnd = isCalled ? callBox.current?.getBoundingClientRect().bottom ?? 0 : 0;
            /** Over the page's end, except on the computer. */
            const stuck = (element: HTMLElement | null) => element && getComputedStyle(element).position === "sticky" ? heightOf(element) : 0;
            const slot = searchBox.current;
            const hasWords = hasRoomForWords({row: barRow.current!, end: barEnd.current!, hasSearch, searchIcon: sizeOf("--control")});
            // A call takes away what else stands there, and what stays doesn't change by it
            const areIcons = !hasWords || (isCalled && sizes.areIcons);
            const next: Sizes = {
                bar: Math.ceil(barBox.height),
                rest: isCalled ? sizes.rest : Math.ceil(barBox.height),
                call: isCalled ? Math.max(0, Math.ceil(callEnd - barBox.bottom)) : 0,
                strip: heightOf(offlineBox.current),
                bottom: stuck(hasMainButton ? mainBox : bottom.current),
                returnStrip: stuck(stripBox),
                // While called the place is as small as the icon and says nothing
                isTight: !slot ? false : areIcons || (isCalled && !isTyping ? sizes.isTight
                    : slot.offsetWidth < LEAST_SEARCH * sizeOf("--width-search")),
                areIcons,
                isUnder: isCalled && roomForCall(barRow.current!, callBox.current?.parentElement ?? null) < LEAST_CALL * sizeOf("--width-search"),
            };
            // First everything goes to its place, and is measured there: the call's room is as high as it is in the end
            if (areIcons !== sizes.areIcons) return setSizes({...sizes, areIcons});
            if (next.isUnder !== sizes.isUnder) {
                isEndFocused.current = Boolean(barEnd.current?.contains(document.activeElement));
                return setSizes({...sizes, isUnder: next.isUnder});
            }
            if ((Object.keys(next) as (keyof Sizes)[]).some(key => next[key] !== sizes[key])) setSizes(next);
        };
        measure.current();
    });
    useLayoutEffect(() => {
        if (isEndFocused.current) barEnd.current?.querySelector("button")?.focus({preventScroll: true});
        isEndFocused.current = false;
    }, [sizes.isUnder]);
    useEffect(() => {
        // Before the browser paints, so what depends on a size is never seen in its old place
        const observer = new ResizeObserver(() => flushSync(() => measure.current()));
        const words = bar.current?.querySelectorAll("nav, [data-words]") ?? [];
        for (const element of [bar.current, barEnd.current, callBox.current, searchBox.current, offlineBox.current, bottom.current, stripBox, mainBox, ...words])
            if (element) observer.observe(element);
        // A look's font comes after the page and may take a line away: measured then too, whatever the observer told before
        const again = () => measure.current();
        void document.fonts?.ready.then(again);
        document.fonts?.addEventListener("loadingdone", again);
        return () => {
            observer.disconnect();
            document.fonts?.removeEventListener("loadingdone", again);
        };
    }, [isOffline, hasSearch, hasMainButton, hasLock, hasReport, isCalled, sizes.isUnder, stripBox, mainBox]);

    // A call that was there when the page opened, or came with the first answer, came over nothing: its room only follows its
    // height, which changes when the font arrives. Held, that would hide the top of the page. Once it is gone, or the first
    // answer was that there is none, every call holds the page
    const [openedWith, setOpenedWith] = useState(givenCall === "loading" ? givenCall : callId === undefined ? null : {id: callId});
    if (openedWith === "loading") {
        if (givenCall !== "loading") setOpenedWith(callId === undefined ? null : {id: callId});
    } else if (openedWith && openedWith.id !== callId) setOpenedWith(null);
    useRoom(room, sizes.bar ? sizes.call : null, {filled: frame, whole: `calc(100dvh - ${SCREEN_TOP})`, isHeld: openedWith === null});
    const callFocus = useCallFocus(isCalled, callBox);

    useBehind(page, Boolean(panelPlace?.isOver));

    const isBottomGone = keyboard.isOpen && !hasMainButton;
    const below = isBottomGone ? 0 : sizes.bottom;
    const end = keyboard.covered + below + sizes.returnStrip;
    useKeptClear(content, underScreenTop(sizes.bar + Math.max(sizes.strip, sizes.call) + result), end);
    useFrameEnd(end);

    const place = useMemo(() => ({
        bar: sizes.bar || null, call: sizes.call, strip: sizes.strip, result, setResult, panel: panelPlace, setPanel, isSearchTight, setIsSearchOpen,
        places: {panel: panelBox, mainButton: mainBox, strip: stripBox}, setStanding, offline,
    }), [offline, sizes, result, panelPlace, isSearchTight, panelBox, mainBox, stripBox, setStanding]);

    const skip = (event: MouseEvent) => {
        event.preventDefault();
        page.current?.focus();
    };
    const onSearchFocus = ({target}: FocusEvent) => {
        if (!isSearchOpen && target.matches("input")) setIsTyping(true);
    };

    // Tab follows what is seen: a call under the bar comes after what stands in it. The call itself never moves in the page, or
    // it could go unread
    const barEndPart = (
        <div ref={barEnd} className={cx("items-center gap-x-2", isCalled ? "hidden shrink-0 computer:flex" : "flex computer:shrink-999999", (!isCalled || sizes.isUnder) && "computer:ms-auto")}>
            {!isCalled && (
                <>
                    {onReport && <span className="hidden computer:block"><BarButton icon={Flag} isIcon={sizes.areIcons} onPress={onReport}>{t("ui.problemOrRequest")}</BarButton></span>}
                    {bell && <Bell {...bell}/>}
                    {account?.length
                        ? <span className="hidden computer:block"><PersonMenu person={person} items={account}/></span>
                        : <span className="hidden px-2 computer:block"><Words>{person}</Words></span>}
                </>
            )}
            {onLock && <span className="hidden computer:block"><BarButton icon={Lock} isIcon={sizes.areIcons} onPress={onLock}>{t("ui.lockOrSwitch")}</BarButton></span>}
        </div>
    );

    return (
        <FrameContext value={place}>
            <OfflineContext value={isOffline}>
            <div ref={frame} className="group/frame flex min-h-[calc(100dvh-var(--trial-strip-height,0px))] flex-col bg-ground">
                <a
                    href={`#${contentId}`}
                    onClick={skip}
                    style={{insetBlockStart: `calc(var(--space-2) + ${SCREEN_TOP})`}}
                    className="focus-ring pointer-events-none fixed start-4 z-message inline-flex min-h-control items-center rounded-control bg-surface px-4 font-label text-main-ink opacity-0 shadow-panel [--ring:var(--bar-focus)] focus:pointer-events-auto focus:opacity-100"
                >
                    {t("ui.skipToContent")}
                </a>

                <header ref={bar} style={{insetBlockStart: SCREEN_TOP}} className="sticky z-dialog shrink-0 bg-bar text-on-bar [--ring:var(--bar-focus)]">
                    <div ref={barRow} style={{minBlockSize: isCalled && sizes.rest ? sizes.rest : undefined}} className={cx("flex min-h-bar-height items-center gap-x-2 pe-4 computer:gap-x-6 computer:px-6", !isCalled && "ps-4")}>
                        <ClinicMark {...clinic} isHidden={isCalled && !isSearchOpen}/>
                        <Destinations destinations={destinations} current={current} onNavigate={onNavigate} isCalled={isCalled}/>
                        {search && (
                            <div
                                ref={searchBox}
                                onFocus={onSearchFocus}
                                onBlur={({currentTarget, relatedTarget}) => !currentTarget.contains(relatedTarget) && setIsTyping(false)}
                                className={cx(
                                    "ms-auto shrink-0 computer:relative computer:ms-0 computer:max-w-search computer:min-w-control",
                                    isCalled && !isTyping ? "computer:flex-none" : "computer:flex-1",
                                    isCalled && isTyping && "computer:min-w-1/6",
                                )}
                            >
                                {search}
                            </div>
                        )}
                        {sizes.isUnder && barEndPart}
                        {/* It has the height of the bar, whatever its own is: the rest lies over the page and moves nothing */}
                        <div
                            className={cx(
                                isCalled ? "flex h-bar-height min-w-0 flex-1 items-start max-computer:order-first computer:ms-auto computer:flex-initial computer:py-1" : "contents",
                                isCalled && sizes.isUnder && "computer:absolute computer:end-6 computer:top-full computer:h-auto computer:w-search",
                                isCalled && isSearchOpen && "max-computer:absolute max-computer:inset-x-0 max-computer:top-full",
                            )}
                        >
                            <div ref={callBox} {...callFocus} className={cx("outline-none", isCalled ? "flex min-h-full w-full" : "absolute")}>
                                {/* Also with no call, so that the next one is read out; empty, it takes no gap in the row */}
                                <DoctorCall {...call ?? NO_CALL}/>
                            </div>
                        </div>
                        {isCalled && sizes.call > 0 && <div aria-hidden style={{blockSize: sizes.call}} className="absolute inset-x-0 top-full -z-1 bg-bar computer:hidden"/>}
                        {!sizes.isUnder && barEndPart}
                    </div>
                </header>

                <div ref={room} className="shrink-0"/>

                <main
                    ref={page}
                    id={contentId}
                    tabIndex={-1}
                    className="flex min-w-0 flex-1 flex-col outline-none max-tablet:group-has-[[data-panel=open]]/frame:invisible computer:group-has-[[data-panel=open]]/frame:pe-[var(--width-panel)]"
                >
                    {offline && (
                        <div ref={offlineBox} data-stays style={{insetBlockStart: underScreenTop(sizes.bar)}} className="sticky z-sticky">
                            <OfflineStrip>{offline}</OfflineStrip>
                        </div>
                    )}
                    <div
                        ref={setStripBox}
                        style={{insetBlockEnd: keyboard.covered + below}}
                        className={cx(!hasStrip ? "hidden" : "px-4 max-computer:sticky max-computer:z-sticky max-computer:order-last max-computer:pb-2 computer:px-6 computer:pt-3")}
                    />
                    <div ref={content} data-kept-clear className={cx("flex-1", ownLook ? "flex flex-col" : "mx-auto w-full max-w-list px-4 pb-8 computer:px-6")}>{children}</div>
                    <div
                        ref={setMainBox}
                        style={{insetBlockEnd: keyboard.covered}}
                        className={cx(!hasMainButton ? "hidden" : "mx-auto w-full max-w-list px-4 computer:px-6 computer:pb-8 max-computer:sticky max-computer:z-sticky max-computer:order-last max-computer:max-w-none max-computer:bg-surface max-computer:py-2 max-computer:shadow-panel")}
                    />
                </main>

                <div ref={setPanelBox} className="contents"/>

                {!hasMainButton && (
                    <BottomBar
                        ref={bottom} destinations={destinations} current={current} onNavigate={onNavigate} person={person} account={account}
                        onLock={onLock} onReport={onReport} isHidden={isBottomGone}
                    />
                )}
            </div>
            </OfflineContext>
        </FrameContext>
    );
};
