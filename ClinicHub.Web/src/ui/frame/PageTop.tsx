import {useLayoutEffect, useRef, useState} from "react";
import {cx} from "../cx.ts";
import {ResultMessage} from "../result/ResultMessage.tsx";
import {BackButton} from "./BackButton.tsx";
import {useFramePlace} from "./place.ts";
import type {PageTopProps} from "./types.ts";

type Spot = { start: number; end: number; up: number };
const isSame = (a: Spot, b: Spot) => a.start === b.start && a.end === b.end && a.up === b.up;

/** Its result stays on the screen as long as its parent does, so it stands directly in the page, above the content. */
export const PageTop = ({title, back, facts, actions, result}: PageTopProps) => {
    const {bar, call, strip, panel, setResult} = useFramePlace();
    const row = useRef<HTMLDivElement>(null);
    const words = useRef<HTMLDivElement>(null);
    const buttons = useRef<HTMLDivElement>(null);
    const message = useRef<HTMLDivElement>(null);
    const [spot, setSpot] = useState<Spot>({start: 0, end: 0, up: 0});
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
            const window = document.documentElement.clientWidth;
            const underPanel = panel && !panel.fills ? panel.width - (isRtl ? outer.left : window - outer.right) : 0;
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
        const measure = () => setResult(element.offsetHeight);
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => {
            observer.disconnect();
            setResult(0);
        };
    }, [hasResult, setResult]);

    const isHidden = hasResult && "invisible";
    return (
        <>
            <div ref={row} className="flex min-h-page-top flex-wrap items-center gap-x-2 gap-y-1 py-1 tablet:gap-x-4">
                {back && <BackButton {...back}/>}
                <div ref={words} className={cx("min-w-min flex-1", isHidden)}>
                    {title !== undefined && <h1 tabIndex={-1} className="text-title font-strong wrap-break-word outline-none">{title}</h1>}
                    {facts && <p className="text-support text-ink-soft">{facts}</p>}
                </div>
                {actions && <div ref={buttons} className="ms-auto flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
            {result && (
                <div
                    data-stays
                    className={cx("visible z-dialog h-0", fills ? "fixed inset-x-4" : "sticky")}
                    style={{
                        insetBlockStart: (bar ?? 0) + (fills ? call : Math.max(strip, call)),
                        marginBlockStart: fills ? 0 : -spot.up,
                        marginBlockEnd: fills ? 0 : spot.up,
                    }}
                >
                    <div ref={message} className="absolute top-0 py-1" style={{insetInlineStart: fills ? 0 : spot.start, insetInlineEnd: fills ? 0 : spot.end}}>
                        <ResultMessage {...result}/>
                    </div>
                </div>
            )}
        </>
    );
};
