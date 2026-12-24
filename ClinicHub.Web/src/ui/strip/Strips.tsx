import {Button} from "../button/Button.tsx";
import {PressGuard} from "../button/PressGuard.tsx";
import {cx} from "../cx.ts";
import {Words} from "../text/Words.tsx";
import type {StripsProps} from "./types.ts";

export const Strips = ({items, most = 3, rest, onOpenRest}: StripsProps) => {
    if (items.length === 0) return null;
    const restOnPhone = items.length - 1;
    const restOnComputer = items.length - most;
    const openRest = () => {
        onOpenRest();
        return "opened" as const;
    };
    return (
        <PressGuard>
            <ul className="flex min-h-row-strip flex-col justify-center gap-x-6 rounded-control bg-surface px-4 py-1 shadow-raised computer:flex-row computer:items-center computer:justify-start">
                {items.slice(0, Math.max(most, 1)).map(({id, text, act}, index) => (
                    <li key={id} data-line className={cx("min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 computer:flex-nowrap", index === 0 ? "flex" : "hidden computer:flex")}>
                        <span className="min-w-field-short flex-1 wrap-break-word computer:flex-initial"><Words>{text}</Words></span>
                        {act && <span className="shrink-0"><Button size="line" name={act.name} records={act.records} onPress={act.onPress}>{act.label}</Button></span>}
                    </li>
                ))}
                {restOnPhone > 0 && (
                    <li className="shrink-0 computer:hidden">
                        <Button kind="quiet" size="line" onPress={openRest}>{rest(restOnPhone)}</Button>
                    </li>
                )}
                {restOnComputer > 0 && (
                    <li className="hidden shrink-0 computer:block">
                        <Button kind="quiet" size="line" onPress={openRest}>{rest(restOnComputer)}</Button>
                    </li>
                )}
            </ul>
        </PressGuard>
    );
};
