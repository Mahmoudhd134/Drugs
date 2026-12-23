import {type FocusEvent, type MouseEvent, useEffect, useId, useLayoutEffect, useMemo, useRef, useState} from "react";
import {flushSync} from "react-dom";
import {useTranslation} from "react-i18next";
import {DoctorCall} from "../call/DoctorCall.tsx";
import type {DoctorCallProps} from "../call/types.ts";
import {cx} from "../cx.ts";
import {useKeyboard} from "../root/useKeyboard.ts";
import {Words} from "../text/Words.tsx";
import {BarButton} from "./BarButton.tsx";
import {Bell} from "./Bell.tsx";
import {BottomBar} from "./BottomBar.tsx";
import {ClinicMark} from "./ClinicMark.tsx";
import {Destinations} from "./Destinations.tsx";
import {PersonMenu} from "./PersonMenu.tsx";
import {FrameContext, type PanelPlace} from "./place.ts";
import type {FrameProps} from "./types.ts";
import {useBehind} from "./useBehind.ts";
import {useCallFocus} from "./useCallFocus.ts";
import {useKeptClear} from "./useKeptClear.ts";
import {useRoom} from "./useRoom.ts";

/** The heights of what stays on the screen, and whether the search field has no room. */
type Sizes = {
    bar: number;
    /** The bar's with no call: what the call replaces may be the tallest in it, and the bar stays as high. */
    rest: number;
    call: number; strip: number; bottom: number; returnStrip: number; isTight: boolean;
};
const UNKNOWN: Sizes = {bar: 0, rest: 0, call: 0, strip: 0, bottom: 0, returnStrip: 0, isTight: false};

const NO_CALL: DoctorCallProps = {call: null, act: {label: "", onPress: () => undefined}, onNoReply: () => undefined};

/** The search field is worth showing from this part of its full width on. */
const LEAST_SEARCH = .6;

const heightOf = (element: HTMLElement | null) => Math.ceil(element?.getBoundingClientRect().height ?? 0);

export const Frame = ({
    clinic, destinations, current, onNavigate, search, bell, person, account, onLock, onReport, call, strip, panel, mainButton, ownLook, children,
}: FrameProps) => {
    const {t} = useTranslation();
    const contentId = useId();
    const keyboard = useKeyboard();
    const frame = useRef<HTMLDivElement>(null);
    const bar = useRef<HTMLElement>(null);
    const callBox = useRef<HTMLDivElement>(null);
    const searchBox = useRef<HTMLDivElement>(null);
    const room = useRef<HTMLDivElement>(null);
    const page = useRef<HTMLElement>(null);
    const content = useRef<HTMLDivElement>(null);
    const stripBox = useRef<HTMLDivElement>(null);
    const bottom = useRef<HTMLDivElement>(null);

    const [sizes, setSizes] = useState(UNKNOWN);
    const [panelPlace, setPanel] = useState<PanelPlace | null>(null);
    const [result, setResult] = useState(0);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isTyping, setIsTyping] = useState(false);

    const [hasStrip, hasSearch, hasMainButton] = [Boolean(strip), Boolean(search), Boolean(mainButton)];
    const isCalled = Boolean(call?.call);
    const isSearchTight = (isCalled || sizes.isTight) && !isTyping;

    const measure = useRef(() => undefined as void);
    useLayoutEffect(() => {
        measure.current = () => {
            if (!bar.current) return;
            const barBox = bar.current.getBoundingClientRect();
            const callEnd = isCalled ? callBox.current?.getBoundingClientRect().bottom ?? 0 : 0;
            const stripStyle = stripBox.current && getComputedStyle(stripBox.current);
            const isStripOnTop = stripStyle?.position === "sticky" && stripStyle.order === "0";
            const stripHeight = heightOf(stripBox.current);
            const slot = searchBox.current;
            const next: Sizes = {
                bar: Math.ceil(barBox.height),
                rest: isCalled ? sizes.rest : Math.ceil(barBox.height),
                call: isCalled ? Math.max(0, Math.ceil(callEnd - barBox.bottom)) : 0,
                strip: isStripOnTop ? stripHeight : 0,
                bottom: bottom.current && getComputedStyle(bottom.current).position === "sticky" ? heightOf(bottom.current) : 0,
                returnStrip: stripStyle?.position === "sticky" && !isStripOnTop ? stripHeight : 0,
                // While called the place is as small as the icon and says nothing
                isTight: !slot ? false : isCalled && !isTyping ? sizes.isTight
                    : slot.offsetWidth < LEAST_SEARCH * parseFloat(getComputedStyle(slot).getPropertyValue("--width-search")),
            };
            if ((Object.keys(next) as (keyof Sizes)[]).some(key => next[key] !== sizes[key])) setSizes(next);
        };
        measure.current();
    });
    useEffect(() => {
        // Before the browser paints, so what depends on a size is never seen in its old place
        const observer = new ResizeObserver(() => flushSync(() => measure.current()));
        for (const {current: element} of [bar, callBox, searchBox, stripBox, bottom]) if (element) observer.observe(element);
        return () => observer.disconnect();
    }, [hasStrip, hasSearch, hasMainButton]);

    useRoom(room, sizes.bar ? sizes.call : null, {filled: frame, whole: "100dvh", isHeld: true});
    const callFocus = useCallFocus(isCalled, callBox);

    useBehind(page, Boolean(panelPlace?.isOver));

    const isBottomGone = keyboard.isOpen && !mainButton;
    const below = isBottomGone ? 0 : sizes.bottom;
    useKeptClear(content, sizes.bar + Math.max(sizes.strip, sizes.call) + result, keyboard.covered + below + sizes.returnStrip);

    const place = useMemo(() => ({
        bar: sizes.bar || null, call: sizes.call, strip: sizes.strip, result, setResult, panel: panelPlace, setPanel, isSearchTight, setIsSearchOpen,
    }), [sizes, result, panelPlace, isSearchTight]);

    const skip = (event: MouseEvent) => {
        event.preventDefault();
        page.current?.focus();
    };
    const onSearchFocus = ({target}: FocusEvent) => {
        if (!isSearchOpen && target.matches("input")) setIsTyping(true);
    };

    return (
        <FrameContext value={place}>
            <div ref={frame} className="group/frame flex min-h-dvh flex-col bg-ground">
                <a
                    href={`#${contentId}`}
                    onClick={skip}
                    className="focus-ring pointer-events-none fixed start-4 top-2 z-message inline-flex min-h-control items-center rounded-control bg-surface px-4 font-label text-main-ink opacity-0 shadow-panel [--ring:var(--bar-focus)] focus:pointer-events-auto focus:opacity-100"
                >
                    {t("ui.skipToContent")}
                </a>

                <header ref={bar} className="sticky top-0 z-dialog shrink-0 bg-bar text-on-bar [--ring:var(--bar-focus)]">
                    <div style={{minBlockSize: isCalled && sizes.rest ? sizes.rest : undefined}} className={cx("flex min-h-bar-height items-center gap-x-2 pe-4 computer:gap-x-6 computer:px-6", !isCalled && "ps-4")}>
                        <ClinicMark {...clinic} isHidden={isCalled && !isSearchOpen}/>
                        <Destinations destinations={destinations} current={current} onNavigate={onNavigate}/>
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
                        {/* It has the height of the bar, whatever its own is: the rest lies over the page and moves nothing */}
                        <div
                            className={cx(
                                isCalled ? "flex h-bar-height min-w-0 flex-1 items-start max-computer:order-first computer:ms-auto computer:flex-initial computer:py-1" : "contents",
                                isCalled && isSearchOpen && "max-computer:absolute max-computer:inset-x-0 max-computer:top-full",
                            )}
                        >
                            <div ref={callBox} {...callFocus} className={cx("outline-none", isCalled && "flex min-h-full w-full")}>
                                {/* Also with no call, so that the next one is read out */}
                                <DoctorCall {...call ?? NO_CALL}/>
                            </div>
                        </div>
                        {isCalled && sizes.call > 0 && <div aria-hidden style={{blockSize: sizes.call}} className="absolute inset-x-0 top-full -z-1 bg-bar computer:hidden"/>}
                        <div className={cx("items-center gap-x-2", isCalled ? "hidden computer:flex" : "flex computer:ms-auto")}>
                            {!isCalled && (
                                <>
                                    {onReport && <span className="hidden computer:block"><BarButton onPress={onReport}>{t("ui.problemOrRequest")}</BarButton></span>}
                                    {bell && <Bell {...bell}/>}
                                    {account?.length
                                        ? <span className="hidden computer:block"><PersonMenu person={person} items={account}/></span>
                                        : <span className="hidden px-2 computer:block"><Words>{person}</Words></span>}
                                </>
                            )}
                            {onLock && <span className="hidden whitespace-nowrap computer:block"><BarButton onPress={onLock}>{t("ui.lockOrSwitch")}</BarButton></span>}
                        </div>
                    </div>
                </header>

                <div ref={room} className="shrink-0"/>

                <main
                    ref={page}
                    id={contentId}
                    tabIndex={-1}
                    className="flex min-w-0 flex-1 flex-col outline-none max-tablet:group-has-[[data-panel=open]]/frame:invisible computer:group-has-[[data-panel=open]]/frame:pe-[var(--width-panel)]"
                >
                    {strip && (
                        <div
                            ref={stripBox}
                            style={{insetBlockStart: sizes.bar, insetBlockEnd: keyboard.covered + below}}
                            className="has-[[role=status]]:sticky has-[[role=status]]:z-sticky not-has-[[role=status]]:px-4 not-has-[[role=status]]:max-computer:sticky not-has-[[role=status]]:max-computer:z-sticky not-has-[[role=status]]:max-computer:order-last not-has-[[role=status]]:max-computer:pb-2 not-has-[[role=status]]:computer:px-6 not-has-[[role=status]]:computer:pt-3"
                        >
                            {strip}
                        </div>
                    )}
                    <div ref={content} data-kept-clear className={cx("flex-1", ownLook ? "flex flex-col" : "mx-auto w-full max-w-list px-4 pb-8 computer:px-6")}>{children}</div>
                    {mainButton && (
                        <div
                            ref={bottom}
                            style={{insetBlockEnd: keyboard.covered}}
                            className="mx-auto w-full max-w-list px-4 computer:px-6 computer:pb-8 max-computer:sticky max-computer:z-sticky max-computer:max-w-none max-computer:bg-surface max-computer:py-2 max-computer:shadow-panel"
                        >
                            {mainButton}
                        </div>
                    )}
                </main>

                {panel}

                {!mainButton && (
                    <BottomBar
                        ref={bottom} destinations={destinations} current={current} onNavigate={onNavigate} person={person} account={account}
                        onLock={onLock} onReport={onReport} isHidden={isBottomGone}
                    />
                )}
            </div>
        </FrameContext>
    );
};
