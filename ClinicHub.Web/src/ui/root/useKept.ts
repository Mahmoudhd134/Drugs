import {useEffect, useRef} from "react";

/** What was shown while it was open: what leaves keeps its words until it is gone, also when the page already forgot them. */
export const useKept = <T, >(value: T, isOpen: boolean): T => {
    const last = useRef(value);
    useEffect(() => {
        if (isOpen) last.current = value;
    });
    return isOpen ? value : last.current;
};
