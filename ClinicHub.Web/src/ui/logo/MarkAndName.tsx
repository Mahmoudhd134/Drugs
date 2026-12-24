import {Words} from "../text/Words.tsx";
import {ClinicLetter, ClinicLogo} from "./ClinicLogo.tsx";
import type {MarkProps} from "./types.ts";

/** A clinic's logo or letter, and its name, which is always there. */
export const MarkAndName = ({name, letter, logo}: MarkProps) => (
    <div className="flex min-w-0 items-center gap-2">
        {logo ? <ClinicLogo logo={logo} letter={letter}/> : <ClinicLetter>{letter}</ClinicLetter>}
        <span className="min-w-0 font-strong wrap-break-word"><Words>{name}</Words></span>
    </div>
);
