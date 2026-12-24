import {createContext, useContext} from "react";

/**
 * The open panel, as wide as it is. `fills`: on the phone it is everything under the bar. `isOver`: on the tablet it lies
 * over the page, which waits until it is closed.
 */
export type PanelPlace = { width: number; fills: boolean; isOver: boolean };

/** Where the Frame draws what a page puts anywhere in itself: hiding or stopping the page behind never touches it. */
export type PlaceName = "panel" | "mainButton" | "strip";

/** What lies over the page, in pixels: measured, since texts wrap and people enlarge them. */
export type FramePlace = {
    /** The height of the bar; `null` before it is measured, and outside a Frame. */
    bar: number | null;
    /** What of the call lies over the page, under the bar. */
    call: number;
    /** The strip that stays under the bar. */
    strip: number;
    /** The result that stands over the page. */
    result: number;
    setResult: (height: number) => void;
    panel: PanelPlace | null;
    setPanel: (panel: PanelPlace | null) => void;
    /** `null` outside a Frame; a place is `null` until the Frame drew it. */
    places: Record<PlaceName, HTMLElement | null> | null;
    /** Something came to a place, or left it. */
    setStanding: (name: PlaceName, change: 1 | -1) => void;
    /** The sentence of being offline: on the phone an open panel hides the page's own strip. */
    offline?: string;
    /** No room for the search field: its icon alone. */
    isSearchTight: boolean;
    setIsSearchOpen: (isOpen: boolean) => void;
};

const nothing = () => undefined;
export const FrameContext = createContext<FramePlace>({
    bar: null, call: 0, strip: 0, result: 0, setResult: nothing, panel: null, setPanel: nothing, places: null, setStanding: nothing, isSearchTight: false, setIsSearchOpen: nothing,
});
export const useFramePlace = () => useContext(FrameContext);
