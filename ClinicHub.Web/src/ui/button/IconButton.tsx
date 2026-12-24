import {useImperativeHandle, useRef} from "react";
import {cx} from "../cx.ts";
import {useTakenPlace} from "../root/useTakenPlace.ts";
import {Tooltip} from "../tooltip/Tooltip.tsx";
import type {ButtonSize, IconButtonProps} from "./types.ts";
import {usePress} from "./usePress.ts";
import {WorkingMark} from "./WorkingMark.tsx";

const SIZES: Record<ButtonSize, string> = {
    line: cx("min-h-control-line min-w-control-line"),
    normal: cx("min-h-control min-w-control"),
    big: cx("min-h-control-big min-w-control-big"),
};

export const IconButton = ({icon: Icon, name, onPress, size = "normal", ref}: IconButtonProps) => {
    const own = useRef<HTMLButtonElement>(null);
    useImperativeHandle(ref, () => own.current!, []);
    useTakenPlace(own);
    const {isWorking, handlers} = usePress(onPress);
    return (
        <Tooltip text={name}>
            <button
                ref={own}
                type="button"
                aria-label={name}
                aria-busy={isWorking || undefined}
                className={cx(
                    "focus-ring inline-flex w-fit shrink-0 items-center justify-center rounded-control text-main-ink press-change hover:bg-main-soft active:bg-main-soft-strong",
                    SIZES[size],
                    isWorking ? "cursor-default" : "active:scale-98",
                )}
                {...handlers}
            >
                {isWorking ? <WorkingMark sizeClassName="size-icon"/> : <Icon className="size-icon" aria-hidden/>}
            </button>
        </Tooltip>
    );
};
