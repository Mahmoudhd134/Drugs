import {Fragment, useEffect, useId, useLayoutEffect, useRef, useState} from "react";
import {ArrowLeft, ArrowRight, X} from "lucide-react";
import {useTranslation} from "react-i18next";
import {useLanguage} from "../../hooks/useLanguage.ts";
import {Button} from "../button/Button.tsx";
import {GuardContext} from "../button/guard.ts";
import {IconButton} from "../button/IconButton.tsx";
import {useClosingGuard} from "../button/useClosingGuard.ts";
import {cx} from "../cx.ts";
import {useFramePlace} from "../frame/place.ts";
import {InPlace} from "../frame/InPlace.tsx";
import {useKeptClear} from "../frame/useKeptClear.ts";
import {useRoom} from "../frame/useRoom.ts";
import {underScreenTop} from "../root/screenTop.ts";
import {useKeyboard} from "../root/useKeyboard.ts";
import {useKept} from "../root/useKept.ts";
import {OfflineStrip} from "../strip/OfflineStrip.tsx";
import {Words} from "../text/Words.tsx";
import type {PanelProps} from "./types.ts";
import {usePanelFocus} from "./usePanelFocus.ts";

export const Panel = (props: PanelProps) => {
    const {open} = props;
    // It stays for its way out
    const [isLeaving, setIsLeaving] = useState(false);
    const [wasOpen, setWasOpen] = useState(open);
    if (open !== wasOpen) {
        setWasOpen(open);
        setIsLeaving(!open);
    }
    const shown = useKept(props, open);
    return open || isLeaving ? <InPlace name="panel"><OpenPanel {...shown} open={open} onGone={setIsLeaving}/></InPlace> : null;
};

const OpenPanel = ({open, onClose, subject, title, children, buttons, returnTo, caller, hasFields = false, onGone}: PanelProps & { onGone: (isLeaving: false) => void }) => {
    const {t} = useTranslation();
    const {dir} = useLanguage();
    const {bar, call, result, setPanel, offline} = useFramePlace();
    const {covered} = useKeyboard();
    const titleId = useId();
    const [fills, setFills] = useState(false);
    /** The heading stays while the rest scrolls, except on the phone and the tablet. */
    const [headHeight, setHeadHeight] = useState(0);
    const [stripHeight, setStripHeight] = useState(0);
    const strip = useRef<HTMLDivElement>(null);
    const panel = useRef<HTMLElement>(null);
    const heading = useRef<HTMLHeadingElement>(null);
    const scroller = useRef<HTMLDivElement>(null);
    const content = useRef<HTMLDivElement>(null);
    const callRoom = useRef<HTMLDivElement>(null);
    const resultRoom = useRef<HTMLDivElement>(null);
    const body = useRef<HTMLDivElement>(null);
    const head = useRef<HTMLDivElement>(null);
    const behind = useRef<HTMLDivElement>(null);

    const guard = useClosingGuard(open, subject);
    const close = () => {
        guard.leave();
        onClose();
    };
    useLayoutEffect(() => {
        if (scroller.current) scroller.current.scrollTop = 0;
    }, [subject]);
    usePanelFocus({open, subject, onClose: close, hasFields, panel, heading});

    useLayoutEffect(() => {
        const element = panel.current;
        if (!open || !element) return;
        const measure = () => {
            const width = element.offsetWidth;
            const isWhole = width >= document.documentElement.clientWidth;
            setFills(isWhole);
            // Drawn on the tablet alone
            const cover = behind.current && getComputedStyle(behind.current);
            setPanel({width, fills: isWhole, isOver: cover?.position === "fixed" && cover.display !== "none"});
            setStripHeight(strip.current?.offsetHeight ?? 0);
            setHeadHeight(head.current && getComputedStyle(head.current).position === "sticky" ? head.current.offsetHeight : 0);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        for (const part of [head.current, strip.current]) if (part) observer.observe(part);
        window.addEventListener("resize", measure);
        return () => {
            observer.disconnect();
            window.removeEventListener("resize", measure);
            setPanel(null);
        };
    }, [open, setPanel, offline]);

    useEffect(() => {
        if (open) return;
        let isStillHere = true;
        // With reduced motion there is none, and it is gone at once
        void Promise.allSettled((panel.current?.getAnimations() ?? []).map(({finished}) => finished)).then(() => isStillHere && onGone(false));
        return () => {
            isStillHere = false;
        };
    }, [open, onGone]);

    const resultHeight = fills ? result : 0;
    // Before the frame is measured nothing is known of what lies over the panel
    const isKnown = bar !== null;
    useRoom(callRoom, isKnown ? call : null, {scroller, filled: content, whole: "100%", isHeld: true});
    useRoom(resultRoom, isKnown ? resultHeight : null, {scroller, filled: content, whole: "100%", isHeld: false});

    useKeptClear(body, call + resultHeight + stripHeight + headHeight, 0);
    useKeptClear(head, call + resultHeight + stripHeight, 0);
    // What comes over the panel's top moves nothing, but the button of the way back may not keep the focus unseen
    useLayoutEffect(() => {
        const focused = head.current?.querySelector("button:focus-visible");
        if (call + resultHeight > 0) focused?.scrollIntoView({block: "nearest", behavior: "instant"});
    }, [call, resultHeight]);

    return (
        <>
        {/* The tablet's page behind the panel: a press on it is a press on the close button */}
        {open && <div ref={behind} aria-hidden data-behind onClick={close} style={{insetBlockStart: bar === null ? undefined : underScreenTop(bar)}} className="fixed inset-x-0 top-bar-height bottom-0 z-panel hidden tablet:block computer:hidden"/>}
        <aside
            ref={panel}
            aria-labelledby={titleId}
            data-panel={open ? "open" : "leaving"}
            aria-hidden={!open || undefined}
            inert={!open}
            style={{insetBlockStart: bar === null ? undefined : underScreenTop(bar), insetBlockEnd: covered}}
            className={cx(
                "line-between fixed inset-x-0 top-bar-height bottom-0 z-panel flex flex-col overflow-clip bg-surface",
                "transition-transform duration-move ease-in-place starting:translate-x-full rtl:starting:-translate-x-full",
                "tablet:start-auto tablet:w-panel tablet:rounded-s-sheet tablet:shadow-panel",
                !open && "translate-x-full duration-small ease-leave rtl:-translate-x-full",
            )}
        >
            <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                <div ref={content} className="flex min-h-full flex-col">
                    <div ref={callRoom} className="shrink-0"/>
                    <div ref={resultRoom} className="shrink-0"/>
                    {/* On the phone the page's own is behind the panel */}
                    {offline && <div ref={strip} style={{insetBlockStart: call + resultHeight}} className="sticky z-sticky shrink-0 tablet:hidden"><OfflineStrip>{offline}</OfflineStrip></div>}
                    <div
                        ref={head}
                        data-kept-clear
                        className={cx("flex shrink-0 items-start gap-2 px-4 py-2 tablet:ps-6 computer:sticky computer:top-0 computer:z-sticky", caller ? "bg-caller-soft" : "bg-surface")}
                    >
                        <div className="tablet:hidden">
                            <IconButton icon={dir === "rtl" ? ArrowRight : ArrowLeft} name={t("ui.back")} onPress={close}/>
                        </div>
                        <h2 ref={heading} id={titleId} tabIndex={-1} className="min-w-0 flex-1 py-1 text-section font-strong wrap-break-word outline-none">
                            <Words>{title}</Words>
                        </h2>
                        <div className="hidden tablet:block">
                            <IconButton icon={X} name={t("ui.close")} onPress={close}/>
                        </div>
                    </div>
                    <div ref={body} data-kept-clear className="flex-1 px-4 py-4 tablet:px-6">
                        {/* Nothing half done with one subject, and no button still working, passes to the next */}
                        <GuardContext value={guard.begin}><Fragment key={subject}>{children}</Fragment></GuardContext>
                    </div>
                </div>
            </div>
            {(returnTo || buttons) && (
                <div className="flex shrink-0 flex-wrap items-center gap-2 px-4 py-3 tablet:px-6">
                    <GuardContext value={guard.begin}>
                        <Fragment key={subject}>
                            {returnTo && <Button name={returnTo.name} records={returnTo.records} onPress={returnTo.onPress}>{returnTo.label}</Button>}
                            {buttons}
                        </Fragment>
                    </GuardContext>
                </div>
            )}
        </aside>
        </>
    );
};
