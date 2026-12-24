import {useTranslation} from "react-i18next";
import {cx} from "../cx.ts";
import {ignoreHeld} from "../root/heldKey.ts";
import {Words} from "../text/Words.tsx";
import {IN_BAR} from "./look.ts";
import {followInside} from "./pressed.ts";
import type {FrameProps} from "./types.ts";

type Props = Pick<FrameProps, "destinations" | "current" | "onNavigate"> & {
    /** A call is in the bar: they keep their place. */
    isCalled: boolean;
};

/** The computer's, in words, in one row: the search and the words at the bar's end become icons first. Below its width the bottom bar has them: css shows one of the two. */
export const Destinations = ({destinations, current, onNavigate, isCalled}: Props) => {
    const {t} = useTranslation();
    return (
        <nav aria-label={t("ui.mainMenu")} className={cx("hidden computer:block", isCalled ? "shrink-0" : "min-w-0")}>
            <ul className="flex flex-wrap items-center gap-x-2">
                {destinations.map(({id, label, href}) => href === undefined ? (
                    <li key={id} className="flex min-h-control items-center px-3 whitespace-nowrap text-on-bar-soft"><span><Words>{label}</Words></span></li>
                ) : (
                    <li key={id}>
                        <a
                            href={href}
                            aria-current={id === current ? "page" : undefined}
                            onKeyDown={ignoreHeld}
                            onClick={event => followInside(event, href, onNavigate)}
                            className={cx(IN_BAR, "inline-flex min-h-control min-w-target px-3 whitespace-nowrap", id === current ? "bg-bar-lift font-strong text-on-bar-lift" : "font-label")}
                        >
                            <span><Words>{label}</Words></span>
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
};
