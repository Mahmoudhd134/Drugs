import {createContext} from "react";

const PLACE_TIME = 3000;
const KEYS_TIME = 1000;

type Place = { rect: DOMRect; mouseLeft: boolean };

const isIn = ({left, right, top, bottom}: DOMRect, x: number, y: number) => x >= left && x <= right && y >= top && y <= bottom;
const isTypedIn = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || target.matches("input:not([type=checkbox], [type=radio], [type=button]), textarea"));

/**
 * Keeps the second press of a double press from reaching whatever took the pressed line's place.
 *
 * The place is the line's rectangle on the screen when it was pressed. It doesn't follow the page: a finger that presses
 * twice stays where it is, while the lines under it move, are scrolled, or are covered by a panel. For the same reason it
 * listens on the window and not on the list, and goes on to its end when the list is gone.
 * `everywhere`: the keys are deaf in the whole page, not in the list alone.
 */
export const createGuard = ({everywhere = false} = {}) => {
    const places = new Set<Place>();
    let list: Element | null = null;
    let running = 0;
    let keysUntil = 0;
    let pointer = "";
    let mouse: { x: number; y: number } | null = null;

    const swallow = (event: Event) => {
        event.stopPropagation();
        // The press before the click moves the focus: out of a field someone types in, never; into one, as usual
        if (event.type === "click" || event.type === "auxclick" || (event.type === "mousedown" && !isTypedIn(event.target))) event.preventDefault();
    };
    const areKeysDeaf = (event: Event) => performance.now() < keysUntil && (everywhere || (event.target instanceof Node && !!list?.contains(event.target)));

    const onPress = (event: MouseEvent) => {
        if (event.type === "pointerdown") pointer = (event as PointerEvent).pointerType;
        // A click made by a key has no count
        const isDeaf = event.type === "click" && event.detail === 0
            ? areKeysDeaf(event)
            : [...places].some(place => !(pointer === "mouse" && place.mouseLeft) && isIn(place.rect, event.clientX, event.clientY));
        if (isDeaf) swallow(event);
    };
    const onKey = (event: KeyboardEvent) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        if (areKeysDeaf(event) && !(event.key === " " && isTypedIn(event.target))) swallow(event);
    };
    const onMouse = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const isOnPage = event.type === "pointermove";
        mouse = isOnPage ? {x: event.clientX, y: event.clientY} : {x: -1, y: -1};
        for (const place of places) if (!isIn(place.rect, mouse.x, mouse.y)) place.mouseLeft = true;
    };

    const PRESSES = ["pointerdown", "mousedown", "pointerup", "mouseup", "click", "auxclick", "dblclick"] as const;
    const listen = (change: "addEventListener" | "removeEventListener") => {
        for (const type of PRESSES) window[change](type, onPress as EventListener, true);
        for (const type of ["keydown", "keyup"]) window[change](type, onKey as EventListener, true);
        window[change]("pointermove", onMouse as EventListener, true);
        document.documentElement[change]("pointerleave", onMouse as EventListener);
    };
    const start = () => {
        if (running++ === 0) listen("addEventListener");
    };
    const stop = () => {
        if (--running === 0) {
            listen("removeEventListener");
            mouse = null;
        }
    };

    return {
        setList: (element: Element | null) => {
            list = element;
        },
        /** An act begins on `button`. The answer is called when it ends, with whether it ended well. */
        begin: (button: Element) => {
            const rect = (button.closest("[data-line]") ?? button).getBoundingClientRect();
            start();
            return (isWell: boolean) => {
                if (!isWell) return stop();
                const place = {rect, mouseLeft: mouse !== null && !isIn(rect, mouse.x, mouse.y)};
                places.add(place);
                keysUntil = performance.now() + KEYS_TIME;
                setTimeout(() => {
                    places.delete(place);
                    stop();
                }, PLACE_TIME);
            };
        },
    };
};

/** The guard round a button, told of its acts. */
export const GuardContext = createContext<ReturnType<typeof createGuard>["begin"] | null>(null);
