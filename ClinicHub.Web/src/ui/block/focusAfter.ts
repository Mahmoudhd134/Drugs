import {type RefObject, useLayoutEffect} from "react";
import {canTake, placeToReturn} from "../root/focus.ts";

type Place = Element | null | undefined;

/** The headings over an element, the nearest first: in its window, its panel or the page. */
export const headingsAbove = (element: Element): HTMLElement[] =>
    [...(element.closest("[role=dialog], [role=alertdialog], aside, main") ?? document.body).querySelectorAll<HTMLElement>("h1, h2, h3, h4")]
        .filter(heading => heading.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING)
        .reverse();

/**
 * When `area` goes from the page while the focus is in it, the focus goes to the first of the places that is still there, else to
 * the page's heading. Whoever moved it elsewhere keeps it. `placesAfter` is asked as the area goes, still in the page, and what it
 * gives back once the page has settled. An area cleans up before the buttons in it, which leave a focus that found its place alone.
 */
export const useFocusAfter = (area: RefObject<HTMLElement | null>, placesAfter: (area: HTMLElement) => () => readonly Place[]) => {
    useLayoutEffect(() => {
        const mounted = area.current;
        return () => {
            if (!mounted?.contains(document.activeElement)) return;
            const places = placesAfter(mounted);
            queueMicrotask(() => {
                const active = document.activeElement;
                if (mounted.isConnected || (active && active !== document.body)) return;
                const place = places().find(canTake);
                if (place && !place.hasAttribute("tabindex")) place.tabIndex = -1;
                placeToReturn(place ?? null)?.focus({preventScroll: true});
            });
        };
    }, [area, placesAfter]);
};
