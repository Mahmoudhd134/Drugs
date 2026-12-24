const widthOf = (element: Element) => element.getBoundingClientRect().width;
const insideOf = (row: HTMLElement) => {
    const {columnGap, paddingInlineStart, paddingInlineEnd} = getComputedStyle(row);
    return {gap: parseFloat(columnGap) || 0, room: row.clientWidth - parseFloat(paddingInlineStart) - parseFloat(paddingInlineEnd)};
};

type BarRow = {
    row: HTMLElement;
    /** The things at the bar's end. */
    end: HTMLElement;
    hasSearch: boolean;
    /** The width of the search as an icon. */
    searchIcon: number;
};

/**
 * Whether the computer's bar has room for the words of the buttons at its end, with the search as an icon and the
 * destinations in one row. It reads widths that are the same whether these buttons show words or icons now: at a width on
 * the border the answer never goes back and forth.
 */
export const hasRoomForWords = ({row, end, hasSearch, searchIcon}: BarRow) => {
    const destinations = row.querySelector("nav > ul");
    if (!destinations || widthOf(destinations) === 0) return true;
    const {gap, room} = insideOf(row);
    const list = [...destinations.children];
    const listGap = parseFloat(getComputedStyle(destinations).columnGap) || 0;

    // As wide as it wants to be, also while it is pressed together
    const {inlineSize, flexShrink} = end.style;
    Object.assign(end.style, {inlineSize: "max-content", flexShrink: "0"});
    const words = [...end.querySelectorAll("[data-words]")].reduce((sum, own) => {
        const icon = own.closest("button")?.querySelector("svg");
        return sum + (icon ? widthOf(own) - widthOf(icon) : 0);
    }, widthOf(end));
    Object.assign(end.style, {inlineSize, flexShrink});

    const parts = [
        widthOf(row.firstElementChild!), list.reduce((sum, own) => sum + widthOf(own), listGap * (list.length - 1)), words,
        ...hasSearch ? [searchIcon] : [],
    ];
    // Widths are rounded here and there: less than a pixel must not break the row
    return parts.reduce((sum, part) => sum + part, gap * (parts.length - 1)) <= room - 1;
};

/** What the row of the bar has left for the call on the computer; nothing to say below it. */
export const roomForCall = (row: HTMLElement, call: Element | null) => {
    const {gap, room} = insideOf(row);
    const others = [...row.children].filter(child => child !== call && child instanceof HTMLElement && child.offsetWidth > 0 && getComputedStyle(child).position !== "absolute");
    return room - others.reduce((sum, child) => sum + widthOf(child) + gap, 0);
};
