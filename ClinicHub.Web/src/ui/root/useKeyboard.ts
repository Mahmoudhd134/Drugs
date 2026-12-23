import {useEffect, useState} from "react";
import {isTypedIn} from "./focus.ts";

/** What it covers at the bottom of the window, and how far the window was pushed up for it: zero where the window itself gets smaller. */
type Keyboard = { isOpen: boolean; covered: number; pushed: number };
const CLOSED: Keyboard = {isOpen: false, covered: 0, pushed: 0};

/** Lower than any on-screen keyboard, higher than a browser's own bars that come and go. */
const LEAST = 120;

/** The on-screen keyboard. Browsers don't tell: a field has the focus and the page lost a good part of its height. */
export const useKeyboard = (): Keyboard => {
    const [keyboard, setKeyboard] = useState(CLOSED);
    useEffect(() => {
        const view = window.visualViewport;
        let full = {width: window.innerWidth, height: window.innerHeight};
        const measure = () => {
            if (window.innerWidth !== full.width || window.innerHeight > full.height) full = {width: window.innerWidth, height: window.innerHeight};
            const scale = view?.scale ?? 1;
            const height = view ? view.height * scale : window.innerHeight;
            const isOpen = isTypedIn(document.activeElement) && full.height - height > LEAST;
            // Enlarged with two fingers, what is seen says nothing about the window
            const pushed = isOpen && view && scale === 1 ? Math.round(view.offsetTop) : 0;
            const covered = isOpen && view && scale === 1 ? Math.max(0, Math.round(window.innerHeight - view.offsetTop - view.height)) : 0;
            setKeyboard(was => was.isOpen === isOpen && was.covered === covered && was.pushed === pushed ? was : {isOpen, covered, pushed});
        };
        measure();
        const places = [[view, "resize"], [view, "scroll"], [window, "resize"], [document, "focusin"], [document, "focusout"]] as const;
        for (const [place, event] of places) place?.addEventListener(event, measure);
        return () => {
            for (const [place, event] of places) place?.removeEventListener(event, measure);
        };
    }, []);
    return keyboard;
};
