import {type ReactNode, useLayoutEffect, useMemo} from "react";
import {UiRoot} from "../../../ui/root/UiRoot.tsx";
import {FIXED, shadesOf} from "../../../ui/theme/look.ts";
import {type ClinicLook, ClinicLookContext} from "../contract/useClinicLook.ts";
import {endFirstPaint} from "./firstPaint.ts";
import {LookChanged} from "./LookChanged.tsx";
import type {AppliedLook} from "./useAppliedLook.ts";

/** The UiRoot of a trial clinic: everything in it has the clinic's look, and nothing outside it. */
export const ClinicLookRoot = ({look: {choice, mark, changed}, children}: { look: AppliedLook; children: ReactNode }) => {
    const {theme, colour} = choice;
    const {name, letter} = mark;
    const {url, failed} = mark.logo ?? {};
    const value = useMemo((): ClinicLook => {
        const {light, dark} = shadesOf({theme, colour});
        return {
            letter,
            logo: url === undefined ? undefined : {url, failed},
            colours: {light: {main: light.main, danger: FIXED.light.danger}, dark: {main: dark.main, danger: FIXED.dark.danger}},
        };
    }, [theme, colour, letter, url, failed]);

    // Before the browser draws: the frame takes the place of what was there before the application
    useLayoutEffect(endFirstPaint, []);

    return (
        <ClinicLookContext value={value}>
            <UiRoot look={choice}>
                {children}
                <LookChanged changed={changed} clinic={name}/>
            </UiRoot>
        </ClinicLookContext>
    );
};
