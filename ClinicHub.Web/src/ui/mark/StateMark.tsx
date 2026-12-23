import {CircleMinus, TriangleAlert} from "lucide-react";
import {cx} from "../cx.ts";
import {Words} from "../text/Words.tsx";
import type {Icon} from "../types.ts";
import type {MarkTone, StateMarkProps} from "./types.ts";

const TONES: Record<MarkTone, string> = {
    plain: cx("text-ink-soft"),
    quiet: cx("rounded-mark bg-sunk px-2 text-ink"),
    paid: cx("rounded-mark bg-paid-soft px-2 text-paid-ink"),
    owed: cx("rounded-mark bg-owed-soft px-2 text-owed-ink"),
    danger: cx("rounded-mark bg-danger-soft px-2 text-danger-ink"),
    caller: cx("rounded-mark bg-caller-soft px-2 text-caller-ink"),
};
/** These two are never told by their colour alone. */
const OWN_ICONS: Partial<Record<MarkTone, Icon>> = {quiet: CircleMinus, danger: TriangleAlert};

export const StateMark = ({children, tone = "plain", icon}: StateMarkProps) => {
    const Icon = icon ?? OWN_ICONS[tone];
    return (
        <span className={cx("inline-flex w-fit max-w-full items-center gap-1 text-support font-label", TONES[tone])}>
            {Icon && <Icon className="size-4" aria-hidden/>}
            <span className="min-w-0 wrap-break-word"><Words>{children}</Words></span>
        </span>
    );
};
