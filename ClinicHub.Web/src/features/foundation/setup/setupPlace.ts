import {createContext} from "react";

/** The setup page's address in a trial clinic. */
export const SETUP_PATH = "/setup";

/** How the setup page was left: whether "More options" was open, how far it was scrolled, and the line that was pressed. */
export type SetupPlace = { isMoreOpen: boolean; scroll: number; pressed: string | null };

/**
 * The places by history entry (`location.key`), kept by the clinic's frame: going back finds the page as it was, opening it
 * from the menu starts at its top, and another clinic starts with none.
 */
export const SetupPlaces = createContext<Map<string, SetupPlace> | null>(null);

/** The state of a page opened from the setup page: back is then the entry before. */
export const FROM_SETUP = {isFromSetup: true};
export const isFromSetup = (state: unknown) =>
    typeof state === "object" && state !== null && "isFromSetup" in state && state.isFromSetup === true;
