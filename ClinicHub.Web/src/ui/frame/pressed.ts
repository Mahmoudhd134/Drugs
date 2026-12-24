import type {MouseEvent} from "react";

/** A press the browser has nothing of its own to do with: no new tab, no download. */
export const isPlainPress = ({button, ctrlKey, metaKey, shiftKey, altKey}: MouseEvent) =>
    button === 0 && !ctrlKey && !metaKey && !shiftKey && !altKey;

/** For a link inside the app: a plain press goes through `onNavigate`, any other stays the browser's. */
export const followInside = (event: MouseEvent, href: string, onNavigate: (href: string) => void) => {
    if (!isPlainPress(event)) return;
    event.preventDefault();
    onNavigate(href);
};
