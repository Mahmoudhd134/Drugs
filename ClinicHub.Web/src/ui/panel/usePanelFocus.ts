import {type RefObject, useEffect, useLayoutEffect, useRef} from "react";
import {firstFieldIn, returnFocus} from "../root/focus.ts";
import {usePortalPlace} from "../root/portalPlace.ts";

type PanelFocusOptions = {
    open: boolean;
    subject: string | number;
    onClose: () => void;
    hasFields: boolean;
    panel: RefObject<HTMLElement | null>;
    heading: RefObject<HTMLElement | null>;
};

/** The focus goes in with the panel and back to what opened it; Esc closes the panel when nothing lies over it. */
export const usePanelFocus = ({open, subject, onClose, hasFields, panel, heading}: PanelFocusOptions) => {
    const popups = usePortalPlace();
    const opener = useRef<Element | null>(null);
    const isOpen = useRef(false);
    const latest = useRef({onClose, hasFields});
    useLayoutEffect(() => {
        latest.current = {onClose, hasFields};
    });

    useLayoutEffect(() => {
        const element = panel.current;
        if (!open) opener.current = null;
        if (!open || !element) return;
        isOpen.current = true;
        // Another subject: what opened it has the focus now, and is the one to return to. When a button in the panel, or in a
        // window over it, went on to it, that one is gone or going: it returns to what opened the panel
        const active = document.activeElement;
        if (active && active !== document.body && !element.contains(active) && !popups?.contains(active)) opener.current = active;
        ((latest.current.hasFields && firstFieldIn(element)) || heading.current)?.focus({preventScroll: true});
        return () => {
            isOpen.current = false;
            returnFocus(element, opener.current, () => isOpen.current);
        };
    }, [open, subject, panel, heading, popups]);

    useEffect(() => {
        if (!open) return;
        const isCovered = () => [...popups?.querySelectorAll("[role=listbox], [role=menu], [role=dialog], [role=alertdialog]") ?? []].some(popup => popup.checkVisibility());
        let wasCovered = false;
        // Asked before the popup hears the key and leaves
        const before = (event: KeyboardEvent) => {
            if (event.key === "Escape") wasCovered = isCovered();
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !wasCovered && !event.defaultPrevented && !event.isComposing) latest.current.onClose();
        };
        window.addEventListener("keydown", before, true);
        window.addEventListener("keydown", onKey);
        return () => {
            window.removeEventListener("keydown", before, true);
            window.removeEventListener("keydown", onKey);
        };
    }, [open, popups]);
};
