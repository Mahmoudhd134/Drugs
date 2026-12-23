import {type ReactNode, useState} from "react";

/** A page that holds one value for the part inside it. */
export const Held = <T, >({start, children}: { start: T; children: (value: T, change: (value: T) => void) => ReactNode }) => {
    const [value, setValue] = useState<T>(start);
    return children(value, next => setValue(() => next));
};
