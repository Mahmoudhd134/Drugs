import {useState} from "react";
import {cx} from "../cx.ts";
import type {MarkProps} from "./types.ts";
import {type Plate, plateFor} from "./plate.ts";

/** The clinic's letter on its exact colour. */
export const ClinicLetter = ({children}: { children: string }) => (
    <span aria-hidden className="outlined flex size-letter shrink-0 items-center justify-center overflow-hidden rounded-mark border-on-bar-soft bg-brand font-strong text-on-brand">
        {children}
    </span>
);

/**
 * The logo whole and in its own proportion, centred on its plate. The place has one size for every logo, before it comes,
 * after it and when it fails, so nothing beside it ever moves.
 */
export const ClinicLogo = ({logo, letter}: { logo: NonNullable<MarkProps["logo"]>; letter: string }) => {
    const {url, failed} = logo;
    // Of this picture: another one is judged anew
    const [seen, setSeen] = useState<{ url: string; as: Plate | "broken" }>();
    const state = seen?.url === url ? seen?.as : undefined;
    if (failed || state === "broken") return <span className="flex h-letter w-logo-width shrink-0"><ClinicLetter>{letter}</ClinicLetter></span>;
    return (
        <span
            aria-hidden
            className={cx(
                "outlined flex h-letter w-logo-width shrink-0 items-center justify-center rounded-mark px-1",
                !state ? "border-transparent" : "border-on-bar-soft",
                state === "light" && "bg-logo-plate", state === "dark" && "bg-logo-plate-dark",
            )}
        >
            {url && (
                <img
                    key={url} src={url} alt=""
                    onLoad={({currentTarget}) => setSeen({url, as: plateFor(currentTarget)})}
                    onError={() => setSeen({url, as: "broken"})}
                    className={cx("h-full w-auto max-w-full object-contain", !state && "invisible")}
                />
            )}
        </span>
    );
};
