import {type RefObject, useLayoutEffect} from "react";

/**
 * What stays on the screen over the start and the end of an area with `data-kept-clear`: nothing focused in the area stops
 * under it. It is the area's own and not the scroller's padding, which would scroll the page for every focus in the bar too.
 */
export const useKeptClear = (area: RefObject<HTMLElement | null>, start: number, end: number) => {
    useLayoutEffect(() => {
        area.current?.style.setProperty("--clear-start", `${start}px`);
        area.current?.style.setProperty("--clear-end", `${end}px`);
    }, [area, start, end]);
};
