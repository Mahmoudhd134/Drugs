import {createContext} from "react";

export const PLACE_TIME = 3000;
export const KEYS_TIME = 1000;
/** The second press of a double press has come by then. */
export const DOUBLE_PRESS = 500;
/** From letting go to the click. */
const PRESS_ENDS = 50;

export type Box = Pick<DOMRect, "left" | "right" | "top" | "bottom">;
/** `own`: what was pressed there. A press on that itself is meant. */
type Place = { rect: Box; mouseLeft: boolean; own?: Element };
/** An act that was pressed a moment ago or still runs. `hasMoved`: the person went on since then, by a key or by a press. */
type Pressed = { button: Element; hasMoved: boolean; until: number };

const isIn = ({left, right, top, bottom}: Box, x: number, y: number) => x >= left && x <= right && y >= top && y <= bottom;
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
 * `onAnyPage`: when what was pressed by a key is gone, the keys are deaf wherever the focus went.
 */
export const createGuard = ({everywhere = false, spares, onAnyPage = false}: { everywhere?: boolean; spares?: string; onAnyPage?: boolean } = {}) => {
    const places = new Set<Place>();
    const pressed = new Set<Pressed>();
    /** What `keep` keeps, by what was pressed last. */
    const held = new WeakMap<Element, { timer: ReturnType<typeof setTimeout>; end: () => void; since: number; time: number; key?: Pressed }>();
    let last: Element | null = null;
    let list: Element | null = null;
    let running = 0;
    let keysUntil = 0;
    let pointer = "";
    /** It went down on a deaf place: it stays deaf until it is over, also when the place is free by then. */
    let isPressDeaf = false;
    /** Where a key went down that is still held. */
    const downOn = new Map<string, EventTarget | null>();
    let mouse: { x: number; y: number } | null = null;

    const swallow = (event: Event) => {
        event.stopPropagation();
        // The press before the click moves the focus: out of a field someone types in, never; into one, as usual
        if (event.type === "click" || event.type === "auxclick" || (event.type === "mousedown" && !isTypedIn(event.target))) event.preventDefault();
    };
    const isGuarded = (event: Event) => everywhere || (event.target instanceof Node && !!list?.contains(event.target));
    /** The pressed button is gone, so the focus went to what took its place, and nobody chose that. */
    const isFocusLeft = () => [...pressed].some(({button, hasMoved, until}) => !hasMoved && !button.isConnected && performance.now() < until);
    const areKeysDeaf = (event: Event) => isFocusLeft() ? onAnyPage || isGuarded(event) : performance.now() < keysUntil && isGuarded(event);
    const goOn = () => pressed.forEach(one => {
        one.hasMoved = true;
    });

    const onPress = (event: MouseEvent) => {
        if (event.type === "pointerdown") pointer = (event as PointerEvent).pointerType;
        // A click made by a key has no count
        const isByKey = event.type === "click" && event.detail === 0;
        const isInPlace = () => !(spares && event.target instanceof Element && event.target.closest(spares)) && [...places].some(place => !(pointer === "mouse" && place.mouseLeft) && !(event.target instanceof Node && place.own?.contains(event.target)) && isIn(place.rect, event.clientX, event.clientY));
        if (event.type === "pointerdown") isPressDeaf = isInPlace();
        if (isByKey ? areKeysDeaf(event) : isPressDeaf || isInPlace()) swallow(event);
        else if (event.type === "pointerdown") goOn();
        // The click comes after it, when there is one
        if (event.type === "pointerup" || event.type === "pointercancel") setTimeout(() => {
            isPressDeaf = false;
        }, PRESS_ENDS);
    };
    const onKey = (event: KeyboardEvent) => {
        if (event.key !== "Enter" && event.key !== " ") return event.type === "keydown" ? goOn() : undefined;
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

    const PRESSES = ["pointerdown", "mousedown", "pointerup", "pointercancel", "mouseup", "click", "auxclick", "dblclick"] as const;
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
        if (isPressDeaf) return void setTimeout(stop, PRESS_ENDS);
        if (--running === 0) {
            listen("removeEventListener");
            mouse = null;
            downOn.clear();
        }
    };

    /** A place that is deaf from now on; what it gives back ends that. */
    const addPlace = (rect: Box, own?: Element) => {
        const place = {rect, own, mouseLeft: mouse !== null && !isIn(rect, mouse.x, mouse.y)};
        places.add(place);
        return () => {
            places.delete(place);
            stop();
        };
    };

    const remember = (own: Element, time: number, end: () => void, key?: Pressed) => {
        held.set(own, {timer: setTimeout(end, time), end, since: performance.now(), time, key});
        last = own;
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
        /** Something was pressed at this point of the screen: for this time only that itself is pressed there. */
        keep: (own: Element, rect: Box, time = DOUBLE_PRESS) => {
            start();
            remember(own, time, addPlace(rect, own));
        },
        /** The same by a key: Enter and Space go nowhere else when it goes away. */
        keepByKey: (own: Element, time = DOUBLE_PRESS) => {
            const one = {button: own, hasMoved: false, until: performance.now() + time};
            start();
            pressed.add(one);
            remember(own, time, () => {
                pressed.delete(one);
                stop();
            }, one);
        },
        /**
         * What was pressed has an act: its place is kept until the answer. The answer is called with whether it stays longer, as
         * when nothing was done and what the page says of it moves other buttons here, and with whether the act was done: the page may
         * go on by it, so the half second begins again.
         */
        hold: (own: Element | null = last) => {
            const kept = own && held.get(own);
            if (!kept) return () => undefined;
            clearTimeout(kept.timer);
            if (kept.key) kept.key.until = Infinity;
            return (staysDeaf = kept.time > DOUBLE_PRESS, isWell = false) => {
                const since = isWell ? performance.now() : kept.since;
                const rest = staysDeaf ? (kept.key ? KEYS_TIME : PLACE_TIME) : Math.max(0, since + DOUBLE_PRESS - performance.now());
                if (kept.key) kept.key.until = performance.now() + rest;
                kept.timer = setTimeout(kept.end, rest);
            };
        },
        setList: (element: Element | null) => {
            list = element;
        },
        /** An act begins on `button`. The answer is called when it ends, with whether it ended well. */
        begin: (button: Element) => {
            const rect = (button.closest("[data-line]") ?? button).getBoundingClientRect();
            const own = {button, hasMoved: false, until: Infinity};
            start();
            // Until the answer only: right after a press `keepByKey` does it. A window or a panel tells when it closes
            if (!everywhere) pressed.add(own);
            return (isWell: boolean): void => {
                pressed.delete(own);
                if (!isWell) return stop();
                keysUntil = performance.now() + KEYS_TIME;
                setTimeout(addPlace(rect), PLACE_TIME);
            };
        },
    };
};

/** The guard round a button, told of its acts. */
export const GuardContext = createContext<ReturnType<typeof createGuard>["begin"] | null>(null);
