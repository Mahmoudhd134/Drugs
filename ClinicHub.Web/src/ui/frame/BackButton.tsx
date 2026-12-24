import {useRef} from "react";
import {ArrowLeft, ArrowRight} from "lucide-react";
import {useLanguage} from "../../hooks/useLanguage.ts";
import {cx} from "../cx.ts";
import {ignoreHeld} from "../root/heldKey.ts";
import {useTakenPlace} from "../root/useTakenPlace.ts";
import {Words} from "../text/Words.tsx";
import {followInside} from "./pressed.ts";
import type {BackButtonProps} from "./types.ts";

export const BackButton = ({children, href, onNavigate}: BackButtonProps) => {
    const {dir} = useLanguage();
    const own = useRef<HTMLAnchorElement>(null);
    useTakenPlace(own);
    const Arrow = dir === "rtl" ? ArrowRight : ArrowLeft;
    return (
        <a
            ref={own}
            href={href}
            onKeyDown={ignoreHeld}
            onClick={event => followInside(event, href, onNavigate)}
            className={cx(
                "focus-ring inline-flex min-h-control min-w-target items-center gap-2 rounded-control py-1 pe-3 font-label text-main-ink",
                "transition duration-press ease-in-place hover:bg-main-soft active:scale-98 active:bg-main-soft-strong",
            )}
        >
            <Arrow className="size-icon" aria-hidden/>
            <span className="min-w-0 wrap-break-word"><Words>{children}</Words></span>
        </a>
    );
};
