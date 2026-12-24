import {useCallback, useEffect, useRef, useState} from "react";
import {useBlocker} from "react-router-dom";
import {registerLeaveCheck} from "../../../utils/leaveCheck.ts";

/**
 * Something typed isn't saved: another page and a logout wait for an answer, whether by a link, the menu or the browser's back.
 * Closing or reloading the tab asks in the browser's own words. A session that ends by itself asks nothing. Needs a data router.
 */
export const useAskBeforeLeaving = (hasUnsaved: boolean) => {
    const leaves = useRef(false);
    const blocker = useBlocker(({currentLocation, nextLocation}) =>
        hasUnsaved && !leaves.current && currentLocation.pathname !== nextLocation.pathname);
    const [logout, setLogout] = useState<{ answer: (leaves: boolean) => void } | null>(null);

    useEffect(() => {
        if (!hasUnsaved) return;
        const ask = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener("beforeunload", ask);
        const unregister = registerLeaveCheck(() => new Promise(resolve => setLogout({answer: resolve})), () => {
            // Still signed in: the next way out asks again
            leaves.current = false;
        });
        return () => {
            window.removeEventListener("beforeunload", ask);
            unregister();
        };
    }, [hasUnsaved]);

    const answer = useCallback((isLeaving: boolean) => {
        if (logout) {
            // The page it leads to then isn't asked about again
            leaves.current = isLeaving;
            logout.answer(isLeaving);
            setLogout(null);
        } else if (blocker.state === "blocked") {
            if (isLeaving) blocker.proceed();
            else blocker.reset();
        }
    }, [logout, blocker]);
    const stay = useCallback(() => answer(false), [answer]);
    const leave = useCallback(() => answer(true), [answer]);
    return {isAsking: logout !== null || blocker.state === "blocked", stay, leave};
};
