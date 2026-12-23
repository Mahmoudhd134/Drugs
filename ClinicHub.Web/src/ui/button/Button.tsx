import {useId} from "react";
import {TriangleAlert} from "lucide-react";
import {cx} from "../cx.ts";
import {Words} from "../text/Words.tsx";
import type {ButtonKind, ButtonProps, ButtonSize} from "./types.ts";
import {StillTrying} from "./StillTrying.tsx";
import {usePress} from "./usePress.ts";
import {WorkingMark} from "./WorkingMark.tsx";

const KINDS: Record<ButtonKind, string> = {
    main: cx("border-transparent bg-main text-on-main hover:bg-main-hover active:bg-main-press"),
    money: cx("border-transparent bg-paid text-on-paid hover:bg-paid-hover active:bg-paid-press"),
    normal: cx("border-main-edge bg-surface text-main-ink hover:bg-main-soft active:bg-main-soft-strong"),
    quiet: cx("border-transparent text-main-ink hover:bg-main-soft active:bg-main-soft-strong"),
    danger: cx("border-danger-edge bg-surface text-danger-ink hover:bg-danger-soft active:bg-danger-soft"),
};
const FILLED_DANGER = cx("border-transparent bg-danger text-on-danger hover:bg-danger-hover active:bg-danger-press");
const DISABLED = cx("cursor-default border-transparent bg-sunk text-ink-soft");

const HEIGHTS: Record<ButtonSize, string> = {
    line: cx("min-h-control-line"),
    normal: cx("min-h-control py-1"),
    big: cx("min-h-control-big py-1"),
};
const SIDES: Record<ButtonSize, string> = {
    line: cx("gap-2 px-3"),
    normal: cx("gap-2 px-4"),
    big: cx("gap-2 px-6"),
};
/** With no icon to take the place of, the mark, its gap and what is left of the sides are together as wide as SIDES. */
const SIDES_WITH_MARK: Record<ButtonSize, string> = {
    line: cx("gap-1 px-1"),
    normal: cx("gap-1 ps-1 pe-2"),
    big: cx("gap-2 ps-2 pe-3"),
};
const MARKS: Record<ButtonSize, string> = {line: cx("size-3"), normal: cx("size-4"), big: cx("size-icon")};

export const Button = ({
    children, onPress, kind = "normal", size = "normal", icon, filled = false, working = false, disabledReason, name, wide = false, ref,
}: ButtonProps) => {
    const reasonId = useId();
    const isDisabled = Boolean(disabledReason);
    const {isWorking: isOwnWork, handlers} = usePress(onPress, working || isDisabled);
    const isWorking = working || isOwnWork;
    const isFilledDanger = kind === "danger" && filled;
    // Danger on a page is known without its colour
    const Icon = icon ?? (kind === "danger" && !filled ? TriangleAlert : undefined);

    return (
        <span className={cx("inline-flex max-w-full flex-wrap items-center gap-x-3 gap-y-1", wide && "w-full")}>
            <button
                ref={ref}
                type="button"
                aria-label={name}
                aria-busy={isWorking || undefined}
                aria-disabled={isDisabled || undefined}
                aria-describedby={isDisabled ? reasonId : undefined}
                className={cx(
                    "outlined focus-ring inline-flex min-w-target max-w-full items-center justify-center rounded-control text-body font-label press-change",
                    HEIGHTS[size],
                    isWorking && !Icon ? SIDES_WITH_MARK[size] : SIDES[size],
                    isDisabled ? DISABLED : isFilledDanger ? FILLED_DANGER : KINDS[kind],
                    !isDisabled && !isWorking && "active:scale-98",
                    isWorking && "cursor-default",
                    wide && "w-full",
                )}
                {...handlers}
            >
                {isWorking ? <WorkingMark sizeClassName={Icon ? "size-icon" : MARKS[size]}/> : Icon && <Icon className="size-icon" aria-hidden/>}
                <span className="min-w-0 wrap-break-word"><Words>{children}</Words></span>
            </button>
            {isWorking && <StillTrying/>}
            {isDisabled && <span id={reasonId} className="text-support text-ink-soft"><Words>{disabledReason}</Words></span>}
        </span>
    );
};
