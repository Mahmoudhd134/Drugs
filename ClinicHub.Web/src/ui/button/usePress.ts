import {type MouseEvent, useContext, useRef, useState} from "react";
import {pressBegan, pressedPlaces} from "../root/everyPress.ts";
import {runPress} from "../root/runPress.ts";
import {isActed, type Outcome, type Press} from "../types.ts";
import {DOUBLE_PRESS, GuardContext} from "./guard.ts";

/**
 * One press at a time: from a press until its promise ends the button works and is deaf. When it was done, or nobody knows, also for
 * the half second after: the button may stand there still and be about the next patient by then. So a press that began before
 * that is over counts for nothing, however late it is let go.
 */
export const usePress = (onPress: Press, isOff = false) => {
    const begin = useContext(GuardContext);
    // The state comes a moment later than a second press can
    const isBusy = useRef(false);
    const deafUntil = useRef(0);
    const [isWorking, setIsWorking] = useState(false);

    const press = async (event: MouseEvent<HTMLButtonElement>) => {
        if (isOff || isBusy.current || pressBegan() < deafUntil.current) return;
        isBusy.current = true;
        const end = begin?.(event.currentTarget);
        const release = pressedPlaces.hold(event.currentTarget);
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
        const isWell = isActed(outcome);
        if (isWell) deafUntil.current = performance.now() + DOUBLE_PRESS;
        end?.(isWell);
        // Done, the guard keeps the whole line from here on
        release(outcome === "notDone" && begin !== null, isWell);
    };

    return {
        isWorking,
        handlers: {
            onClick: press,
        },
    };
};
