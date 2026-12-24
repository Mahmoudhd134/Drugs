import {type Box, createGuard} from "../button/guard.ts";

/**
 * The rule of the double press and of the held key, for everything that is pressed: it listens at the root, so no part can go
 * round it and none has to know of it. What an act's answer adds (usePress, OpenMenu, PressGuard) comes on top.
 */
export const pressedPlaces = createGuard({onAnyPage: true});

const TAKES_PRESSES = "button, a[href], label, [role=button], [role=option], [role=menuitem], [role=gridcell]";
/** What isn't one of these, like the page beside an open panel, is as big as the page: only where the finger was counts. */
const FINGER = 8;

/** Inside this interface, and not in one of the older pages that stand in its frame. */
const isOurs = (target: EventTarget | null): target is Element =>
    target instanceof Element && Boolean(target.closest("[data-clinic-ui], [data-older-page]")?.hasAttribute("data-clinic-ui"));

const placeOf = (own: Element, isButton: boolean, x: number, y: number): Box | null => {
    const {left, right, top, bottom, width, height} = own.getBoundingClientRect();
    // It has no place on the screen
    if (width === 0 && height === 0) return null;
    const finger = {left: x - FINGER, right: x + FINGER, top: y - FINGER, bottom: y + FINGER};
    return !isButton ? finger : {
        left: Math.min(left, finger.left), right: Math.max(right, finger.right), top: Math.min(top, finger.top), bottom: Math.max(bottom, finger.bottom),
    };
};

const onClick = (event: MouseEvent) => {
    if (!isOurs(event.target)) return;
    const button = event.target.closest(TAKES_PRESSES);
    const own = button ?? event.target;
    // A click made by a key has no count
    if (event.detail === 0) {
        // One in a menu or a list gives the focus back to what opened that, where a second Enter only opens it again
        if (!own.matches("[role=menuitem], [role=option]")) pressedPlaces.keepByKey(own);
        return;
    }
    const place = placeOf(own, button !== null, event.clientX, event.clientY);
    if (place) pressedPlaces.keep(own, place);
};

/** A key held down is one press: its repeats would press what the first one opened, or what took the place of what it did. */
const onKeyDown = (event: KeyboardEvent) => {
    if (!event.repeat || (event.key !== "Enter" && event.key !== " ") || !isOurs(event.target)) return;
    if (event.target.matches(event.key === " " ? "input:not([type=checkbox], [type=radio]), textarea, [contenteditable]" : "textarea, [contenteditable]")) return;
    event.preventDefault();
    event.stopPropagation();
};

let roots = 0;

/** On the document, under the window: a press that a guard stops there never comes here, and counts for nothing. */
export const watchEveryPress = () => {
    if (roots++ === 0) {
        document.addEventListener("click", onClick, true);
        document.addEventListener("keydown", onKeyDown, true);
    }
    return () => {
        if (--roots > 0) return;
        document.removeEventListener("click", onClick, true);
        document.removeEventListener("keydown", onKeyDown, true);
    };
};
