import {useLayoutEffect, useRef, useState} from "react";
import {cx} from "../cx.ts";
import {ResultMessage} from "../result/ResultMessage.tsx";
import {underScreenTop} from "../root/screenTop.ts";
import {Words} from "../text/Words.tsx";
import {BackButton} from "./BackButton.tsx";
import {useFramePlace} from "./place.ts";
import type {PageTopProps} from "./types.ts";
import {useRoom} from "./useRoom.ts";

type Spot = { start: number; end: number; up: number };
const isSame = (a: Spot | null, b: Spot) => a?.start === b.start && a.end === b.end && a.up === b.up;

/** Its result stays on the screen as long as its parent does, so it stands directly in the page, above the content. */
export const PageTop = ({title, back, facts, actions, result}: PageTopProps) => {
    const {bar, call, strip, panel, setResult} = useFramePlace();
    const row = useRef<HTMLDivElement>(null);
    const words = useRef<HTMLDivElement>(null);
    const buttons = useRef<HTMLDivElement>(null);
    const message = useRef<HTMLDivElement>(null);
    const room = useRef<HTMLDivElement>(null);
    /** `null` until it is measured. */
    const [spot, setSpot] = useState<Spot | null>(null);
    const [height, setHeight] = useState(0);
    const hasResult = Boolean(result?.result);
    const fills = Boolean(panel?.fills);

    // The result takes the place of the words. Where that is too narrow for a sentence and its buttons, or where
    // the page's buttons went under them, it lies under the row
    useLayoutEffect(() => {
        const element = row.current;
        const place = words.current;
        if (!element || !place) return;
        const measure = () => {
            const isRtl = getComputedStyle(element).direction === "rtl";
            const outer = element.getBoundingClientRect();
            const inner = place.getBoundingClientRect();
            const enough = Math.min(outer.width, parseFloat(getComputedStyle(element).getPropertyValue("--width-search")));
            const under = buttons.current?.getBoundingClientRect().top ?? 0;
            const isBeside = inner.width >= enough - 1 && under < inner.bottom;
            const [atRight, atLeft] = [Math.round(outer.right - inner.right), Math.round(inner.left - outer.left)];
            // On a tablet the panel lies over the end of the page
            const seen = document.documentElement.clientWidth;
            const underPanel = panel && !panel.fills ? panel.width - (isRtl ? outer.left : seen - outer.right) : 0;
            const next = {
                start: isBeside ? isRtl ? atRight : atLeft : 0,
                end: Math.max(isBeside ? isRtl ? atLeft : atRight : 0, underPanel, 0),
                up: isBeside ? element.offsetHeight : 0,
            };
            setSpot(was => isSame(was, next) ? was : next);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        observer.observe(place);
        return () => observer.disconnect();
    }, [panel]);

    useLayoutEffect(() => {
        const element = message.current;
        if (!element || !hasResult) return;
        const measure = () => {
            setHeight(element.offsetHeight);
            setResult(element.offsetHeight);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => {
            observer.disconnect();
            setHeight(0);
            setResult(0);
        };
    }, [hasResult, setResult]);

    // What of it doesn't fit in the row would lie over the first things of the page, with nothing above them to scroll to
    useRoom(room, spot && Math.max(0, height - spot.up), {isHeld: false});

    const isHidden = cx(hasResult && "invisible");
    return (
        <>
            <div ref={row} className="flex min-h-page-top flex-wrap items-center gap-x-2 gap-y-1 py-1 tablet:gap-x-4">
                {back && <BackButton {...back}/>}
                <div ref={words} className={cx("min-w-0 grow", isHidden)}>
                    {title !== undefined && <h1 tabIndex={-1} className="text-title font-strong wrap-break-word outline-none"><Words>{title}</Words></h1>}
                    {/* As wide as the title lets it be: a line of facts never sends the buttons under the title */}
                    {facts && <p className="w-0 min-w-full text-support text-ink-soft"><Words>{facts}</Words></p>}
                </div>
                {actions && <div ref={buttons} className="ms-auto flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
            {result && (
                <div
                    data-stays
                    className={cx("visible z-dialog h-0", fills ? "fixed inset-x-4" : "sticky")}
                    style={{
                        insetBlockStart: underScreenTop((bar ?? 0) + (fills ? call : Math.max(strip, call))),
                        marginBlockStart: fills ? 0 : -(spot?.up ?? 0),
                        marginBlockEnd: fills ? 0 : spot?.up ?? 0,
                    }}
                >
                    <div ref={message} className="absolute top-0 py-1" style={{insetInlineStart: fills ? 0 : spot?.start ?? 0, insetInlineEnd: fills ? 0 : spot?.end ?? 0}}>
                        <ResultMessage {...result}/>
                    </div>
                </div>
            )}
            <div ref={room}/>
        </>
    );
};
