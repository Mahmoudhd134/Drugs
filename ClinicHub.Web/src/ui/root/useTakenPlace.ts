import {type RefObject, useLayoutEffect} from "react";
import {firstStopIn, placeToReturn} from "./focus.ts";

/** Where an element stands: its parents up to the page, each with the number of the child that leads to it. */
const placeOf = (element: Element) => {
    const steps: { parent: Element; index: number }[] = [];
    for (let child = element; child.parentElement; child = child.parentElement)
        steps.push({parent: child.parentElement, index: [...child.parentElement.children].indexOf(child)});
    return steps;
};

const HEADINGS = "h1, h2, h3, h4";

/** What stands now where `steps` led, else the heading of its section. A whole page that changed starts at its heading. */
const takenPlace = (steps: ReturnType<typeof placeOf>): HTMLElement | null => {
    const step = steps.find(({parent}) => parent.isConnected);
    if (!step || step.parent.matches("main, [data-kept-clear], [data-clinic-ui], body")) return placeToReturn(null);
    const taker = step.parent.children[step.index];
    const next = taker && firstStopIn(taker);
    if (next) return next;
    const heading = step.parent.closest("section, article, aside, [role=dialog]")?.querySelector<HTMLElement>(HEADINGS) ?? null;
    if (heading && !heading.hasAttribute("tabindex")) heading.tabIndex = -1;
    return placeToReturn(heading);
};

/** When `element` goes from the page while it has the focus, the focus goes to what took its place, never to nothing. */
export const useTakenPlace = (element: RefObject<HTMLElement | null>) => {
    useLayoutEffect(() => {
        const mounted = element.current;
        return () => {
            if (!mounted || document.activeElement !== mounted) return;
            // It is still in the page here; the rest of the change comes now, and with it what takes the place
            const steps = placeOf(mounted);
            queueMicrotask(() => {
                const active = document.activeElement;
                if (!mounted.isConnected && (!active || active === document.body)) takenPlace(steps)?.focus({preventScroll: true});
            });
        };
    }, [element]);
};
