import {createContext, useContext} from "react";
import type {MarkProps} from "../../../ui/logo/types.ts";
import type {Mode} from "../../../ui/theme/derive.ts";

/** The clinic's look as it is on the screen, for what can't take a colour from a name (a drawing, a file). */
export type ClinicLook = Pick<MarkProps, "letter" | "logo"> & {
    /** By day and at night, as `#rrggbb`. `danger` is the same in every look. */
    colours: Record<Mode, { main: string; danger: string }>;
};

export const ClinicLookContext = createContext<ClinicLook | null>(null);

export const useClinicLook = (): ClinicLook => {
    const look = useContext(ClinicLookContext);
    if (!look) throw new Error("useClinicLook must be used inside a trial clinic's frame");
    return look;
};
