import {createContext, useContext} from "react";

/** Where windows, menus and messages are drawn: inside the UiRoot, after its content. */
export const PortalPlace = createContext<HTMLElement | null>(null);
export const usePortalPlace = () => useContext(PortalPlace);
