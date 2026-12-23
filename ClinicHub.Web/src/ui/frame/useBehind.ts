import {type RefObject, useLayoutEffect} from "react";

/**
 * While `isBehind`, nothing on the page takes a press, the focus or a screen reader, except what stays on the screen: the
 * result (`data-stays`) and a strip that only tells something. The things are marked one by one, since nothing inside an
 * inert element can be taken out of it.
 */
export const useBehind = (page: RefObject<HTMLElement | null>, isBehind: boolean) => {
    useLayoutEffect(() => {
        const element = page.current;
        if (!element || !isBehind) return;
        const marked = new Set<Element>();
        const mark = () => {
            const things = [...element.children].flatMap(child => child.matches("[data-kept-clear]") ? [...child.children] : [child]);
            for (const thing of things) {
                if (marked.has(thing) || thing.matches("[data-stays], [inert]") || (thing.querySelector("[role=status]") && !thing.querySelector("button, a"))) continue;
                thing.toggleAttribute("inert", true);
                marked.add(thing);
            }
        };
        mark();
        // What the page adds meanwhile
        const observer = new MutationObserver(mark);
        for (const list of [element, element.querySelector(":scope > [data-kept-clear]")]) if (list) observer.observe(list, {childList: true});
        return () => {
            observer.disconnect();
            for (const thing of marked) thing.removeAttribute("inert");
        };
    }, [page, isBehind]);
};
