import {type MouseEvent, useRef} from "react";
import type {Press} from "../types.ts";

/** A press the browser has nothing of its own to do with: no new tab, no download. */
export const isPlainPress = ({button, ctrlKey, metaKey, shiftKey, altKey}: MouseEvent) =>
    button === 0 && !ctrlKey && !metaKey && !shiftKey && !altKey;

/** For a link inside the app: a plain press goes through `onNavigate`, any other stays the browser's. */
export const followInside = (event: MouseEvent, href: string, onNavigate: (href: string) => void) => {
    if (!isPlainPress(event)) return;
    event.preventDefault();
    onNavigate(href);
};

/** One press at a time, for the buttons of the bar. */
export const useOnePress = (onPress: Press) => {
    const isBusy = useRef(false);
    return async () => {
        if (isBusy.current) return;
        isBusy.current = true;
        try {
            await onPress();
        } catch {
            // What went wrong is the page's to say
        } finally {
            isBusy.current = false;
        }
    };
};
