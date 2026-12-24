import {Button} from "../button/Button.tsx";
import {Words} from "../text/Words.tsx";
import type {StripProps} from "./types.ts";

export const Strip = ({children, act}: StripProps) => (
    <div className="flex min-h-row-strip flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-control bg-surface px-4 py-1 shadow-raised computer:flex-nowrap computer:justify-start">
        <p className="min-w-field-short flex-1 wrap-break-word computer:flex-initial"><Words>{children}</Words></p>
        {act && <span className="shrink-0"><Button size="line" name={act.name} records={act.records} onPress={act.onPress}>{act.label}</Button></span>}
    </div>
);
