import {useState} from "react";
import {cx} from "../cx.ts";
import {Words} from "../text/Words.tsx";
import type {FrameProps} from "./types.ts";

/** The clinic's logo or letter, and its name. `isHidden`: a call has its place, except on the computer. */
export const ClinicMark = ({name, letter, logo, isHidden}: FrameProps["clinic"] & { isHidden: boolean }) => {
    const [failed, setFailed] = useState<string>();
    const hasLogo = logo && logo.url !== failed;
    return (
        <div className={cx("flex min-w-0 items-center gap-2 computer:max-w-1/6 computer:shrink-0", isHidden && "max-computer:hidden")}>
            <span
                aria-hidden
                className={cx(
                    "outlined flex size-letter shrink-0 items-center justify-center overflow-hidden rounded-mark border-on-bar-soft font-strong",
                    !hasLogo ? "bg-brand text-on-brand" : logo.isLight ? "bg-logo-plate-dark" : "bg-logo-plate",
                )}
            >
                {hasLogo ? <img src={logo.url} alt="" onError={() => setFailed(logo.url)} className="size-full object-contain"/> : letter}
            </span>
            <span className="min-w-0 font-strong wrap-break-word"><Words>{name}</Words></span>
        </div>
    );
};
