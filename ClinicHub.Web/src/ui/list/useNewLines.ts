import {type KeyboardEvent, type RefObject, useLayoutEffect, useRef} from "react";
import {DOUBLE_PRESS} from "../button/guard.ts";
import {runPress} from "../root/runPress.ts";
import type {Outcome, Press} from "../types.ts";
import {linesOf, stopOf} from "./lines.ts";

/**
 * «اعرض 50 أخرى»: when the next lines are there the focus goes to the first of them, unless the person moved it from the button
 * meanwhile. `button`: what holds the button.
 */
export const useNewLines = (list: RefObject<HTMLUListElement | null>, button: RefObject<HTMLElement | null>) => {
    /** The line that was the last when it was pressed. */
    const last = useRef<string | undefined>(undefined);
    /** The second Enter of a double press on the button doesn't open the line the focus went to. */
    const deafUntil = useRef(0);

    useLayoutEffect(() => {
        if (last.current === undefined) return;
        const lines = linesOf(list.current);
        const first = lines[lines.findIndex(line => line.dataset.line === last.current) + 1];
        if (!first) return;
        last.current = undefined;
        const active = document.activeElement;
        if (!active || active === document.body || button.current?.contains(active)) {
            deafUntil.current = performance.now() + DOUBLE_PRESS;
            stopOf(first).focus({preventScroll: true});
        }
    });

    const showMore = (onMore: Press): Outcome | Promise<Outcome> => {
        const lines = linesOf(list.current);
        last.current = lines[lines.length - 1]?.dataset.line;
        const end = (outcome: Outcome) => {
            if (outcome === "notDone") last.current = undefined;
            return outcome;
        };
        const answer = runPress(onMore);
        return answer instanceof Promise ? answer.then(end) : end(answer);
    };
    const onKeyDownCapture = (event: KeyboardEvent) => {
        if ((event.key !== "Enter" && event.key !== " ") || performance.now() >= deafUntil.current) return;
        event.preventDefault();
        event.stopPropagation();
    };
    return {showMore, onKeyDownCapture};
};
