import {headingsAbove} from "../block/focusAfter.ts";
import {canTake} from "../root/focus.ts";

export const linesOf = (list: Element | null) => [...list?.querySelectorAll<HTMLElement>("[data-line]") ?? []];

/** Where the focus stands on a line: the name when it opens something, else the line itself. */
export const stopOf = (line: HTMLElement) => line.querySelector<HTMLElement>("[data-stop]") ?? line;

const PRESSED = "a[href], button, input, select, textarea, [tabindex]";

/** The line Tab comes to has its stops; on every other line there is none, until it is that one. */
export const setStops = (line: HTMLElement, isCurrent: boolean) => {
    const stop = stopOf(line);
    line.tabIndex = -1;
    stop.tabIndex = isCurrent ? 0 : -1;
    for (const element of line.querySelectorAll<HTMLElement>(PRESSED)) {
        if (element === stop) continue;
        if (!isCurrent) {
            element.dataset.tabKept ??= element.getAttribute("tabindex") ?? "";
            element.tabIndex = -1;
        } else if (element.dataset.tabKept !== undefined) {
            if (element.dataset.tabKept === "") element.removeAttribute("tabindex");
            else element.setAttribute("tabindex", element.dataset.tabKept);
            delete element.dataset.tabKept;
        }
    }
};

/** After a line went: the next one, the one before it, the block that came in place of the list, the heading. */
export const placesAfterLine = (line: HTMLElement) => {
    const list = line.closest("ul");
    const lines = linesOf(list);
    const at = lines.indexOf(line);
    const near = [...lines.slice(at + 1), ...lines.slice(0, at).reverse()];
    const headings = headingsAbove(line);
    return () => {
        const other = near.find(canTake) ?? linesOf(list).find(canTake);
        const block = [...document.querySelectorAll("[data-block]")].find(one => headingsAbove(one)[0] === headings[0]);
        return [other && stopOf(other), block, ...headings];
    };
};

/** After the line's button went and the line stayed: the line. */
export const placesAfterAct = (act: HTMLElement) => {
    const line = act.closest<HTMLElement>("[data-line]");
    return () => [line && stopOf(line)];
};
