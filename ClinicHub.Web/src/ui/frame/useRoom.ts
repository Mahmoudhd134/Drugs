import {type RefObject, useLayoutEffect, useRef} from "react";

/** After the last movement of the page, so that no movement of a finger is broken. */
const STILL = 150;

type RoomOptions = {
    /** What scrolls; the document unless said. */
    scroller?: RefObject<HTMLElement | null>;
    /** What fills `whole` even with little in it: it grows with the room, else there would be nothing to scroll. */
    filled?: RefObject<HTMLElement | null>;
    whole?: "100dvh" | "100%";
    /** Everything else stays where it is on the screen also at the very top. Without it the top is pushed down. */
    isHeld: boolean;
};

/**
 * Room at the top of what scrolls, as high as what lies over it there. It comes and goes in one step with the same amount
 * of scrolling, so nothing on the screen moves, and what is covered is reached by scrolling up. `height` is `null` until it
 * is known; what is there from the start only takes its room.
 */
export const useRoom = (room: RefObject<HTMLElement | null>, height: number | null, {scroller, filled, whole, isHeld}: RoomOptions) => {
    const isPlaced = useRef(false);
    useLayoutEffect(() => {
        const element = room.current;
        const area = scroller ? scroller.current : document.scrollingElement as HTMLElement | null;
        if (!element || !area || height === null) return;

        const put = (size: number) => {
            element.style.blockSize = `${size}px`;
            if (filled?.current) filled.current.style.minBlockSize = `calc(${whole} + ${size}px)`;
        };
        const fit = () => {
            const now = element.offsetHeight;
            const at = area.scrollTop;
            if (now === height) return;
            // The browser's own way of holding the page would add to ours
            area.style.overflowAnchor = "none";
            if (height > now) {
                put(height);
                if (isHeld || at > 0) area.scrollTo({top: at + height - now, behavior: "instant"});
            } else {
                // Seen at the very top, the room can't leave without a movement: what is left goes when it is scrolled away
                const gone = Math.min(now - height, at);
                put(isHeld ? now - gone : height);
                area.scrollTo({top: at - gone, behavior: "instant"});
            }
            requestAnimationFrame(() => {
                area.style.overflowAnchor = "";
            });
        };
        if (isPlaced.current) fit();
        else put(height);
        isPlaced.current = true;

        let timer: ReturnType<typeof setTimeout> | undefined;
        const onScroll = () => {
            clearTimeout(timer);
            if (element.offsetHeight > height) timer = setTimeout(() => element.offsetHeight > height && area.scrollTop >= element.offsetHeight - height && fit(), STILL);
        };
        const source = scroller ? area : document;
        source.addEventListener("scroll", onScroll, {passive: true});
        return () => {
            clearTimeout(timer);
            source.removeEventListener("scroll", onScroll);
        };
    }, [room, height, scroller, filled, whole, isHeld]);
};
