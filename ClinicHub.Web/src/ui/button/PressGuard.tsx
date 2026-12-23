import {useState} from "react";
import {createGuard, GuardContext} from "./guard.ts";
import type {PressGuardProps} from "./types.ts";

export const PressGuard = ({children}: PressGuardProps) => {
    const [guard] = useState(createGuard);
    return (
        <GuardContext value={guard.begin}>
            <div ref={guard.setList} className="contents">{children}</div>
        </GuardContext>
    );
};
