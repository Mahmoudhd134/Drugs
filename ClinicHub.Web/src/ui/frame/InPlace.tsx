import {type ReactNode, useLayoutEffect} from "react";
import {createPortal} from "react-dom";
import {type PlaceName, useFramePlace} from "./place.ts";

/** Draws a part in its place of the Frame, wherever the page put it; outside a Frame it stands where it is. */
export const InPlace = ({name, children}: { name: PlaceName; children: ReactNode }) => {
    const {places, setStanding} = useFramePlace();
    useLayoutEffect(() => {
        setStanding(name, 1);
        return () => setStanding(name, -1);
    }, [name, setStanding]);
    if (!places) return children;
    const place = places[name];
    return place && createPortal(children, place);
};
