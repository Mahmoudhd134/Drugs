import {useCallback, useLayoutEffect, useRef} from "react";

/**
 * A window gives one answer each time it is opened: the first press. What is pressed after it, also while the window goes away, does nothing.
 * Another subject without closing is another window: give it its own `key`.
 */
export const useOneAnswer = (open: boolean) => {
    const isAnswered = useRef(false);
    useLayoutEffect(() => {
        if (open) isAnswered.current = false;
    }, [open]);
    return useCallback((answer: () => void) => {
        if (isAnswered.current) return;
        isAnswered.current = true;
        answer();
    }, []);
};
