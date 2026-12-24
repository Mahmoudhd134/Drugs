import {type RefObject, useLayoutEffect} from "react";
import {canTake, firstStopIn, placeToReturn} from "./focus.ts";

/** Where an element stands: its parents up to the page, each with the number of the child that leads to it. */
const placeOf = (element: Element) => {
    const steps: { parent: Element; index: number }[] = [];
    for (let child = element; child.parentElement; child = child.parentElement)
        steps.push({parent: child.parentElement, index: [...child.parentElement.children].indexOf(child)});
    return steps;
};

const HEADINGS = "h1, h2, h3, h4";
const SECTIONS = "section, article, aside, [role=dialog], [role=alertdialog]";

/** The heading of the nearest section that has one to see. In a panel or a window that is at last its own title. */
const headingOver = (element: Element): HTMLElement | null => {
    for (let section = element.closest(SECTIONS); section; section = section.parentElement?.closest(SECTIONS) ?? null) {
        const heading = [...section.querySelectorAll(HEADINGS)].find(canTake);
        if (heading) return heading;
    }
    return null;
};

/** What stands now where `steps` led, else the heading of its section. A whole page that changed starts at its heading. */
const takenPlace = (steps: ReturnType<typeof placeOf>): HTMLElement | null => {
    const step = steps.find(({parent}) => parent.isConnected);
    if (!step || step.parent.matches("main, main > [data-kept-clear], [data-clinic-ui], body")) return placeToReturn(null);
    const taker = step.parent.children[step.index];
    const next = taker && firstStopIn(taker);
    if (next) return next;
    const heading = headingOver(step.parent);
    if (heading && !heading.hasAttribute("tabindex")) heading.tabIndex = -1;
    return placeToReturn(heading);
};

/** Asked as the element goes: what it opened is still in the page then. */
const holdsFocus = (popup: RefObject<HTMLElement | null> | undefined) => Boolean(popup?.current?.contains(document.activeElement));

/**
 * When `element` goes from the page while it has the focus, the focus goes to what took its place, never to nothing.
 * `popup`: what it opened, which goes with it and may have the focus in its stead.
 */
export const useTakenPlace = (element: RefObject<HTMLElement | null>, popup?: RefObject<HTMLElement | null>) => {
    useLayoutEffect(() => {
        const mounted = element.current;
        return () => {
            if (!mounted || (document.activeElement !== mounted && !holdsFocus(popup))) return;
            // It is still in the page here; the rest of the change comes now, and with it what takes the place
            const steps = placeOf(mounted);
            queueMicrotask(() => {
                const active = document.activeElement;
                if (!mounted.isConnected && (!active || active === document.body)) takenPlace(steps)?.focus({preventScroll: true});
            });
        };
    }, [element, popup]);
};
