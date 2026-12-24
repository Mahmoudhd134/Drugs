import {useRef} from "react";
import {useTranslation} from "react-i18next";
import {Button} from "../button/Button.tsx";
import {PressGuard} from "../button/PressGuard.tsx";
import {WorkingMark} from "../button/WorkingMark.tsx";
import {cx} from "../cx.ts";
import {Words} from "../text/Words.tsx";
import type {ListProps} from "./types.ts";
import {useNewLines} from "./useNewLines.ts";
import {useOneStop} from "./useOneStop.ts";

/** How many lines a list begins with, and how many a press adds. */
const AT_ONCE = 50;

/**
 * The columns of the tablet and the computer, the same for every line: the mark, the name, four facts, the state, the reason, the
 * act. One that no line uses takes no room.
 */
const COLUMNS = cx("tablet:grid tablet:grid-cols-[auto_minmax(25%,1fr)_repeat(4,fit-content(20%))_fit-content(25%)_fit-content(30%)_auto]");

export const List = ({label, children, busy, more}: ListProps) => {
    const {t} = useTranslation();
    const list = useRef<HTMLUListElement>(null);
    const rest = useRef<HTMLDivElement>(null);
    const stops = useOneStop(list);
    const {showMore, onKeyDownCapture} = useNewLines(list, rest);
    const left = more ? more.total - more.shown : 0;
    return (
        <div className="relative flex flex-col gap-3">
            <PressGuard>
                {/* Its role is said: without bullets some browsers no longer count it as a list */}
                <ul ref={list} role="list" aria-label={label} aria-busy={busy || undefined} onKeyDownCapture={onKeyDownCapture} {...stops}
                    className={cx("line-between overflow-clip rounded-surface bg-surface shadow-raised", COLUMNS)}>
                    {children}
                </ul>
            </PressGuard>
            {/* On the edge, so that it moves and covers nothing */}
            {busy && (
                <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 flex justify-center">
                    <span className="fully-round -translate-y-1/2 bg-surface p-1 text-main-ink shadow-raised"><WorkingMark sizeClassName="size-4"/></span>
                </div>
            )}
            {/* Not in the guard: at the end of a longer list it may stand on the same place of the screen, and can be pressed again */}
            {more && left > 0 && (
                <div ref={rest} className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <Button onPress={() => showMore(more.onMore)}>{t("ui.showMore", {count: Math.min(AT_ONCE, left)})}</Button>
                    <span className="text-ink-soft"><Words>{t("ui.shownOf", {shown: more.shown, total: more.total})}</Words></span>
                </div>
            )}
        </div>
    );
};
