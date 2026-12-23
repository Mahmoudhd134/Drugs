import {type RefObject, useLayoutEffect} from "react";

/**
 * A search's open list (Base UI) hides the page from a screen reader, though the page still takes the focus. The library
 * passes by whatever has `aria-live`; an empty one says nothing else.
 */
export const useSeenPage = (isOpen: boolean, inside: RefObject<Element | null>) => {
    useLayoutEffect(() => {
        const root = inside.current?.closest("[data-clinic-ui]");
        if (!isOpen || !root) return;
        root.setAttribute("aria-live", "");
        return () => root.removeAttribute("aria-live");
    }, [isOpen, inside]);
};
