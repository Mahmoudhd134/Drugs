import {type ReactNode, useRef} from "react";
import {useFocusAfter} from "../block/focusAfter.ts";
import {Button} from "../button/Button.tsx";
import {cx} from "../cx.ts";
import {Menu} from "../menu/Menu.tsx";
import {Words} from "../text/Words.tsx";
import {LineName} from "./LineName.tsx";
import {placesAfterAct, placesAfterLine} from "./lines.ts";
import type {LineProps} from "./types.ts";

const LINE = cx("focus-ring-inside relative flex min-h-row-list items-center gap-x-3 px-4 py-1 transition-colors duration-press tablet:col-span-full tablet:grid tablet:grid-cols-subgrid tablet:gap-x-0");
const FACTS: Record<number, string> = {0: cx("tablet:col-start-3"), 1: cx("tablet:col-start-4"), 2: cx("tablet:col-start-5"), 3: cx("tablet:col-start-6")};
/** On the phone a row of its own; on a wide screen what is in it stands in the line's columns. */
const ROW = cx("flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 tablet:contents");

const isThere = (part: ReactNode) => part !== undefined && part !== null && part !== false && part !== "";

export const Line = ({id, name, mark, facts = [], state, reason, act, menu, open, isOpen}: LineProps) => {
    const line = useRef<HTMLLIElement>(null);
    useFocusAfter(line, placesAfterLine);
    const hasMenu = menu !== undefined && menu.length > 0;
    return (
        <li
            ref={line}
            data-line={id}
            tabIndex={-1}
            aria-current={!open && isOpen || undefined}
            className={cx(LINE, isOpen ? "bg-surface-quiet" : open && "hover:bg-main-soft")}
        >
            {/* An edge and no fill: it is seen in the system's own colours too */}
            {isOpen && <span aria-hidden className="absolute inset-y-0 start-0 border-s-(length:--focus-width) border-solid border-main"/>}
            {/* Under each other by the last digit, which is at the right in both languages */}
            {isThere(mark) && <div className="tabular shrink-0 text-end font-number rtl:text-start max-tablet:min-w-6 tablet:col-start-1 tablet:pe-4"><Words>{mark}</Words></div>}
            <div className="flex min-w-0 grow flex-col gap-1 tablet:contents">
                <div className={ROW}>
                    <div className="min-w-0 wrap-anywhere tablet:col-start-2 tablet:pe-4">
                        {open ? <LineName open={open} isOpen={isOpen}>{name}</LineName> : <span className="font-label"><Words>{name}</Words></span>}
                    </div>
                    {facts.map((fact, index) => isThere(fact) && (
                        <div key={index} className={cx("text-ink-soft max-tablet:min-w-0 wrap-break-word tablet:pe-4", FACTS[index])}><Words>{fact}</Words></div>
                    ))}
                </div>
                {(isThere(state) || reason) && (
                    <div className={ROW}>
                        {isThere(state) && <div className="max-tablet:min-w-0 tablet:col-start-7 tablet:pe-4"><Words>{state}</Words></div>}
                        {reason && <div className="text-support max-tablet:min-w-0 wrap-break-word tablet:col-start-8 tablet:pe-4"><Words>{reason}</Words></div>}
                    </div>
                )}
            </div>
            {(act || hasMenu) && (
                // Over the name's area
                <div className="relative flex shrink-0 items-center justify-end gap-2 max-tablet:max-w-1/2 tablet:col-start-9 tablet:[&_button]:whitespace-nowrap">
                    {act && <OwnAct><Button size="line" name={act.name} records={act.records} onPress={act.onPress}>{act.label}</Button></OwnAct>}
                    {/* On the phone the rarer acts are in what the line opens */}
                    {hasMenu && <OwnAct isWideOnly={open !== undefined}><Menu items={menu} of={name}/></OwnAct>}
                </div>
            )}
        </li>
    );
};

const OwnAct = ({children, isWideOnly = false}: { children: ReactNode; isWideOnly?: boolean }) => {
    const area = useRef<HTMLDivElement>(null);
    useFocusAfter(area, placesAfterAct);
    return <div ref={area} className={cx("min-w-0", isWideOnly && "max-tablet:hidden")}>{children}</div>;
};
