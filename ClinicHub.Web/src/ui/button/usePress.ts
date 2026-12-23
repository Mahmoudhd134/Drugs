import {type KeyboardEvent, type MouseEvent, useContext, useRef, useState} from "react";
import type {Press} from "../types.ts";
import {GuardContext} from "./guard.ts";

/** One press at a time: from a press until its promise ends the button works and is deaf. */
export const usePress = (onPress: Press, isOff: boolean) => {
    const begin = useContext(GuardContext);
    // The state comes a moment later than a second press can
    const isBusy = useRef(false);
    const [isWorking, setIsWorking] = useState(false);

    const press = async (event: MouseEvent<HTMLButtonElement>) => {
        if (isOff || isBusy.current) return;
        isBusy.current = true;
        const end = begin?.(event.currentTarget);
        let isWell = false;
        try {
            const answer = onPress();
            if (answer) {
                setIsWorking(true);
                // What went wrong is the page's to say: it made the promise
                isWell = await answer.then(() => true, () => false);
            } else {
                isWell = true;
            }
        } finally {
            isBusy.current = false;
            setIsWorking(false);
            end?.(isWell);
        }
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
