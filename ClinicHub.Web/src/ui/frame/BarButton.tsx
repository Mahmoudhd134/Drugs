import {type ReactNode, type Ref, useImperativeHandle, useRef} from "react";
import {usePress} from "../button/usePress.ts";
import {cx} from "../cx.ts";
import {useTakenPlace} from "../root/useTakenPlace.ts";
import {Words} from "../text/Words.tsx";
import {Tooltip} from "../tooltip/Tooltip.tsx";
import type {Icon, Press} from "../types.ts";
import {IN_BAR} from "./look.ts";

type BarButtonProps = {
    children: string;
    /** In place of the words when the bar has no room for them; the words stay its name, and its tooltip. */
    icon: Icon;
    isIcon: boolean;
    onPress: Press;
};
export const BarButton = ({children, icon: Icon, isIcon, onPress}: BarButtonProps) => {
    const own = useRef<HTMLButtonElement>(null);
    useTakenPlace(own);
    const {isWorking, handlers} = usePress(onPress);
    return (
        <Tooltip text={children} disabled={!isIcon}>
            <button ref={own} type="button" aria-busy={isWorking || undefined} {...handlers} className={cx(IN_BAR, "relative inline-flex min-h-control min-w-target px-3 py-1")}>
                {isIcon && <Icon className="size-icon" aria-hidden/>}
                {/* `data-words`: as wide as the words are, also while they aren't seen (barRow.ts) */}
                <span className={cx(isIcon && "unseen")}><span data-words className="inline-block whitespace-nowrap"><Words>{children}</Words></span></span>
            </button>
        </Tooltip>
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
