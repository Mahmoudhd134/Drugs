import {useTranslation} from "react-i18next";
import {cx} from "../cx.ts";
import {Words} from "../text/Words.tsx";
import {IN_BAR} from "./look.ts";
import {followInside} from "./pressed.ts";
import type {FrameProps} from "./types.ts";

type Props = Pick<FrameProps, "destinations" | "current" | "onNavigate"> & {
    /** No search and no call stands beside them: they take the room they need. */
    isAlone: boolean;
};

/** The computer's, in words. Below its width the bottom bar has them: css shows one of the two. */
export const Destinations = ({destinations, current, onNavigate, isAlone}: Props) => {
    const {t} = useTranslation();
    return (
        <nav aria-label={t("ui.mainMenu")} className={cx("hidden computer:block", isAlone ? "min-w-0" : "max-w-1/3 shrink-0")}>
            <ul className="flex flex-wrap items-center gap-x-2">
                {destinations.map(({id, label, href}) => href === undefined ? (
                    <li key={id} className="flex min-h-control items-center px-3 whitespace-nowrap text-on-bar-soft"><span><Words>{label}</Words></span></li>
                ) : (
                    <li key={id}>
                        <a
                            href={href}
                            aria-current={id === current ? "page" : undefined}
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
