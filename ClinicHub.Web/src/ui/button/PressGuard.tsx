import {useCallback, useContext, useState} from "react";
import {createGuard, GuardContext} from "./guard.ts";
import type {PressGuardProps} from "./types.ts";

export const PressGuard = ({children}: PressGuardProps) => {
    const [guard] = useState(createGuard);
    // A list in a panel: its act may close the panel
    const outer = useContext(GuardContext);
    const begin = useCallback((button: Element) => {
        const ends = [guard.begin(button), outer?.(button)];
        return (isWell: boolean) => ends.forEach(end => end?.(isWell));
    }, [guard, outer]);
    return (
        <GuardContext value={begin}>
            <div ref={guard.setList} data-press-guard className="contents">{children}</div>
        </GuardContext>
    );
};
