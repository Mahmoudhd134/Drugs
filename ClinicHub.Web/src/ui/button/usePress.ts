import {type KeyboardEvent, type MouseEvent, useContext, useRef, useState} from "react";
import {runPress} from "../root/runPress.ts";
import type {Outcome, Press} from "../types.ts";
import {GuardContext} from "./guard.ts";

/** One press at a time: from a press until its promise ends the button works and is deaf. */
export const usePress = (onPress: Press, isOff = false) => {
    const begin = useContext(GuardContext);
    // The state comes a moment later than a second press can
    const isBusy = useRef(false);
    const [isWorking, setIsWorking] = useState(false);

    const press = async (event: MouseEvent<HTMLButtonElement>) => {
        if (isOff || isBusy.current) return;
        isBusy.current = true;
        const end = begin?.(event.currentTarget);
        const answer = runPress(onPress);
        let outcome: Outcome;
        if (answer instanceof Promise) {
            setIsWorking(true);
            outcome = await answer;
        } else {
            outcome = answer;
        }
        isBusy.current = false;
        setIsWorking(false);
        // With no answer it may have been done: only what surely wasn't may be pressed again at once
        end?.(outcome !== "notDone");
    };

    return {
        isWorking,
        handlers: {
            onClick: press,
            /** A key held down is one press. */
            onKeyDown: (event: KeyboardEvent) => {
                if (event.repeat && event.key === "Enter") event.preventDefault();
            },
        },
    };
};
