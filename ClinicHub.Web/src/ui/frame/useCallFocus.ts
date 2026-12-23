import {type FocusEvent, type MouseEvent, type RefObject, useLayoutEffect, useRef} from "react";
import {placeToReturn} from "../root/focus.ts";

/**
 * The call takes no focus. A press on it with the mouse or a finger leaves the focus, the caret and the phone's keyboard
 * where they are; who went to it by keyboard is back in the same field when it is answered.
 */
export const useCallFocus = (isCalled: boolean, box: RefObject<HTMLElement | null>) => {
    const before = useRef<Element | null>(null);
    const last = useRef<Element | null>(null);

    // Before the call comes: what it replaces in the bar loses the focus with its place
    useLayoutEffect(() => {
        const remember = (event: Event) => {
            last.current = event.target as Element;
        };
        document.addEventListener("focusin", remember);
        return () => document.removeEventListener("focusin", remember);
    }, []);

    const wasCalled = useRef(isCalled);
    useLayoutEffect(() => {
        if (wasCalled.current === isCalled) return;
        wasCalled.current = isCalled;
        const isLost = !document.activeElement || document.activeElement === document.body;
        if (isCalled) {
            before.current = null;
            // Gone from the page in this same step: the place that took its place holds the focus, on neither of its acts
            if (isLost && last.current && !last.current.isConnected) box.current?.focus({preventScroll: true});
        } else {
            if (isLost && before.current) placeToReturn(before.current)?.focus({preventScroll: true});
            before.current = null;
        }
    }, [isCalled, box]);

    return {
        tabIndex: -1,
        onMouseDown: (event: MouseEvent) => event.preventDefault(),
        onFocus: ({relatedTarget, currentTarget}: FocusEvent) => {
            if (relatedTarget instanceof Element && !currentTarget.contains(relatedTarget)) before.current = relatedTarget;
        },
    };
};
