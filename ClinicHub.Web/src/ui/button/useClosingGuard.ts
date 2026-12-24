import {useLayoutEffect, useState} from "react";
import {createGuard} from "./guard.ts";

/** How long after an act ended its window or panel may close and still count as closed by it. */
const SOON = 1000;

const createClosingGuard = () => {
    const guard = createGuard({everywhere: true});
    let last: { end: (isWell: boolean) => void; timer?: ReturnType<typeof setTimeout> } | null = null;
    const settle = (isClosed: boolean) => {
        if (!last) return;
        const {end, timer} = last;
        last = null;
        clearTimeout(timer);
        end(isClosed);
    };
    return {
        begin: (button: Element) => {
            settle(false);
            const own: NonNullable<typeof last> = {end: guard.begin(button)};
            last = own;
            return (isWell: boolean) => {
                if (last !== own) return;
                if (isWell) own.timer = setTimeout(() => last === own && settle(false), SOON);
                else settle(false);
            };
        },
        /** Closed, or gone on to another subject: what comes under the finger isn't pressed by a second press. */
        close: () => settle(true),
        /** The person closed it: nothing was done, and the next press is meant. */
        leave: () => settle(false),
    };
};

/** Guards the place of an act that closes what it stands in, like a line in a PressGuard; Enter and Space everywhere. */
export const useClosingGuard = (open: boolean, subject?: string | number) => {
    const [guard] = useState(createClosingGuard);
    useLayoutEffect(() => open ? () => guard.close() : undefined, [open, subject, guard]);
    return guard;
};
