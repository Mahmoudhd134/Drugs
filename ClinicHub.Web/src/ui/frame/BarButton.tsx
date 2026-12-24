import {type ReactNode, type Ref, useImperativeHandle, useRef} from "react";
import {usePress} from "../button/usePress.ts";
import {cx} from "../cx.ts";
import {useTakenPlace} from "../root/useTakenPlace.ts";
import {Words} from "../text/Words.tsx";
import {Tooltip} from "../tooltip/Tooltip.tsx";
import type {Icon, Press} from "../types.ts";
import {IN_BAR} from "./look.ts";

export const BarButton = ({children, onPress}: { children: string; onPress: Press }) => {
    const own = useRef<HTMLButtonElement>(null);
    useTakenPlace(own);
    const {isWorking, handlers} = usePress(onPress);
    return (
        <button ref={own} type="button" aria-busy={isWorking || undefined} {...handlers} className={cx(IN_BAR, "inline-flex min-h-control min-w-target px-3 py-1")}>
            <span className="min-w-0"><Words>{children}</Words></span>
        </button>
    );
};

type BarIconButtonProps = {
    icon: Icon;
    name: string;
    onPress: Press;
    /** On the icon's corner. */
    badge?: ReactNode;
    ref?: Ref<HTMLButtonElement>;
};
export const BarIconButton = ({icon: Icon, name, onPress, badge, ref}: BarIconButtonProps) => {
    const own = useRef<HTMLButtonElement>(null);
    useImperativeHandle(ref, () => own.current!, []);
    useTakenPlace(own);
    const {isWorking, handlers} = usePress(onPress);
    return (
        <Tooltip text={name}>
            <button ref={own} type="button" aria-label={name} aria-busy={isWorking || undefined} {...handlers} className={cx(IN_BAR, "inline-flex min-h-control min-w-control shrink-0")}>
                <span className="relative">
                    <Icon className="size-icon" aria-hidden/>
                    {badge}
                </span>
            </button>
        </Tooltip>
    );
};
