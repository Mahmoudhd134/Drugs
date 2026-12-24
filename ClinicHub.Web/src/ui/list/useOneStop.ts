import {type FocusEvent, type KeyboardEvent, type RefObject, useCallback, useLayoutEffect, useRef} from "react";
import {linesOf, setStops, stopOf} from "./lines.ts";

const MOVES: Record<string, (at: number, last: number) => number> = {
    ArrowDown: (at, last) => Math.min(at + 1, last),
    ArrowUp: at => Math.max(at - 1, 0),
    Home: () => 0,
    End: (_, last) => last,
};
/** It has a use of its own for these keys: a field, or a button that opens a menu or a list. */
const OWN_KEYS = "input, select, textarea, [contenteditable], [aria-haspopup], [role=combobox], [role=radio], [role=spinbutton]";

/**
 * The whole list is one stop for Tab, at the line that had the focus last, by its id: wherever the line is by now. The arrows,
 * Home and End move between the lines. The stops are set in the page itself: a line's buttons are parts that know no list.
 */
export const useOneStop = (list: RefObject<HTMLUListElement | null>) => {
    /** Until the focus has been in the list it is the first line, whichever that is. */
    const current = useRef<{ id?: string; index: number }>({index: 0});

    const settle = useCallback(() => {
        const lines = linesOf(list.current);
        if (lines.length === 0) return;
        const {id, index} = current.current;
        const found = id === undefined ? -1 : lines.findIndex(line => line.dataset.line === id);
        const at = found < 0 ? Math.min(index, lines.length - 1) : found;
        if (id !== undefined) current.current = {id: lines[at].dataset.line, index: at};
        lines.forEach((line, other) => setStops(line, other === at));
    }, [list]);

    useLayoutEffect(settle);
    // A line may draw itself anew without the list
    useLayoutEffect(() => {
        if (!list.current) return;
        const observer = new MutationObserver(settle);
        observer.observe(list.current, {childList: true, subtree: true});
        return () => observer.disconnect();
    }, [list, settle]);

    /** The line something happened on. What a line's menu holds is drawn elsewhere, though its events come here too. */
    const lineOf = (target: EventTarget) =>
        target instanceof Element && list.current?.contains(target) ? target.closest<HTMLElement>("[data-line]") : null;

    return {
        onFocus: ({target}: FocusEvent) => {
            const line = lineOf(target);
            if (!line) return;
            current.current = {id: line.dataset.line, index: linesOf(list.current).indexOf(line)};
            settle();
        },
        onKeyDown: (event: KeyboardEvent) => {
            const line = lineOf(event.target);
            const move = MOVES[event.key];
            if (!line || !move || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
            if ((event.target as Element).closest(OWN_KEYS)) return;
            event.preventDefault();
            const lines = linesOf(list.current);
            stopOf(lines[move(lines.indexOf(line), lines.length - 1)]).focus();
        },
    };
};
