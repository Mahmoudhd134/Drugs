import {useEffect} from "react";
import {useBlocker} from "react-router-dom";

/**
 * Something typed isn't saved: another page waits for an answer (`state === "blocked"`), whether by a link, the menu or the browser's
 * back. Closing or reloading the tab asks in the browser's own words. A session that ends asks nothing. Needs a data router.
 */
export const useAskBeforeLeaving = (hasUnsaved: boolean) => {
    const blocker = useBlocker(({currentLocation, nextLocation}) => hasUnsaved && currentLocation.pathname !== nextLocation.pathname);
    useEffect(() => {
        if (!hasUnsaved) return;
        const ask = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener("beforeunload", ask);
        return () => window.removeEventListener("beforeunload", ask);
    }, [hasUnsaved]);
    return blocker;
};
