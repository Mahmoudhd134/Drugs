import {createContext} from "react";

const PLACE_TIME = 3000;
const KEYS_TIME = 1000;
/** The second press of a double press has come by then. */
const DOUBLE_PRESS = 500;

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
 * `spares`: what is pressed in such an element is meant, also over a deaf place.
 */
export const createGuard = ({everywhere = false, spares}: { everywhere?: boolean; spares?: string } = {}) => {
    const places = new Set<Place>();
    let list: Element | null = null;
    let running = 0;
    let keysUntil = 0;
    let pointer = "";
    /** Where a key went down that is still held. */
    const downOn = new Map<string, EventTarget | null>();
    let mouse: { x: number; y: number } | null = null;

    const swallow = (event: Event) => {
        event.stopPropagation();
        // The press before the click moves the focus: out of a field someone types in, never; into one, as usual
        if (event.type === "click" || event.type === "auxclick" || (event.type === "mousedown" && !isTypedIn(event.target))) event.preventDefault();
    };
    const isGuarded = (event: Event) => everywhere || (event.target instanceof Node && !!list?.contains(event.target));
    const areKeysDeaf = (event: Event) => performance.now() < keysUntil && isGuarded(event);

    const onPress = (event: MouseEvent) => {
        if (event.type === "pointerdown") pointer = (event as PointerEvent).pointerType;
        // A click made by a key has no count
        const isDeaf = event.type === "click" && event.detail === 0
            ? areKeysDeaf(event)
            : !(spares && event.target instanceof Element && event.target.closest(spares)) && [...places].some(place => !(pointer === "mouse" && place.mouseLeft) && isIn(place.rect, event.clientX, event.clientY));
        if (isDeaf) swallow(event);
    };
    const onKey = (event: KeyboardEvent) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        const isFresh = event.type === "keydown" && !event.repeat;
        if (isFresh) downOn.set(event.key, event.target);
        // Held since before the focus came here: it belongs to what was pressed, however long it is held
        const isElsewhere = !isFresh && downOn.get(event.key) !== event.target;
        if (event.type === "keyup") downOn.delete(event.key);
        if (isElsewhere && isGuarded(event) && !isTypedIn(event.target)) {
            event.preventDefault();
            return swallow(event);
        }
        if (areKeysDeaf(event) && !(event.key === " " && isTypedIn(event.target))) {
            // Held on, it stays deaf
            if (isFresh) downOn.set(event.key, null);
            swallow(event);
        }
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
            downOn.clear();
        }
    };

    /** A place that is deaf from now on; what it gives back ends that. */
    const addPlace = (rect: DOMRect) => {
        const place = {rect, mouseLeft: mouse !== null && !isIn(rect, mouse.x, mouse.y)};
        places.add(place);
        return () => {
            places.delete(place);
            stop();
        };
    };

    return {
        /**
         * What was pressed goes at once (a menu), so its place is deaf from the press on, not from the end of its act. The answer
         * is called when that ends: when nothing was done or something only opened, only the second press of a double press is still kept away.
         */
        cover: (element: Element) => {
            const since = performance.now();
            start();
            const end = addPlace(element.getBoundingClientRect());
            let timer = setTimeout(end, PLACE_TIME);
            return (isWell: boolean) => {
                const left = since + DOUBLE_PRESS - performance.now();
                if (isWell || performance.now() - since >= PLACE_TIME) return;
                clearTimeout(timer);
                timer = setTimeout(end, Math.max(0, left));
            };
        },
        setList: (element: Element | null) => {
            list = element;
        },
        /** An act begins on `button`. The answer is called when it ends, with whether it ended well. */
        begin: (button: Element) => {
            const rect = (button.closest("[data-line]") ?? button).getBoundingClientRect();
            start();
            return (isWell: boolean) => {
                if (!isWell) return stop();
                keysUntil = performance.now() + KEYS_TIME;
                setTimeout(addPlace(rect), PLACE_TIME);
            };
        },
    };
};

/** The guard round a button, told of its acts. */
export const GuardContext = createContext<ReturnType<typeof createGuard>["begin"] | null>(null);
