import {useEffect, useState} from "react";

/** What a scene shows now. A test changes it from outside the page's own controls, with the event `scene`. */
export const useStage = <T extends object>(first: T) => {
    const [stage, setStage] = useState(first);
    useEffect(() => {
        const hear = (event: Event) => setStage(now => ({...now, ...(event as CustomEvent<Partial<T>>).detail}));
        window.addEventListener("scene", hear);
        return () => window.removeEventListener("scene", hear);
    }, []);
    return [stage, (change: Partial<T>) => setStage(now => ({...now, ...change}))] as const;
};
