import {type ReactNode, useState} from "react";
import {cx} from "../cx.ts";
import type {MarkProps} from "./types.ts";
import {type Plate, plateFor} from "./plate.ts";

/** The clinic's letter on its exact colour. */
export const ClinicLetter = ({children}: { children: string }) => (
    <span aria-hidden className="outlined flex size-letter shrink-0 items-center justify-center overflow-hidden rounded-mark border-on-bar-soft bg-brand font-strong text-on-brand">
        {children}
    </span>
);

/** One size for every logo, before it comes, after it and when it fails, so nothing beside it moves. What is left over is on the outer side. */
const Place = ({children}: { children: ReactNode }) => <span className="flex h-letter w-logo-width shrink-0 justify-end">{children}</span>;

/** The logo whole and in its own proportion, on a plate as wide as it needs, beside the name. */
export const ClinicLogo = ({logo, letter}: { logo: NonNullable<MarkProps["logo"]>; letter: string }) => {
    const {url, failed} = logo;
    // Of this picture: another one is judged anew
    const [seen, setSeen] = useState<{ url: string; as: Plate | "broken" }>();
    const state = seen?.url === url ? seen?.as : undefined;
    if (failed || state === "broken") return <Place><ClinicLetter>{letter}</ClinicLetter></Place>;
    return (
        <Place>
            {url && (
                <span
                    aria-hidden
                    className={cx(
                        "outlined flex h-letter max-w-full items-center justify-center rounded-mark border-on-bar-soft px-1",
                        !state && "invisible", state === "light" && "bg-logo-plate", state === "dark" && "bg-logo-plate-dark",
                    )}
                >
                    <img
                        key={url} src={url} alt=""
                        onLoad={({currentTarget}) => setSeen({url, as: plateFor(currentTarget)})}
                        onError={() => setSeen({url, as: "broken"})}
                        className="h-full w-auto max-w-full object-contain"
                    />
                </span>
            )}
        </Place>
    );
};
