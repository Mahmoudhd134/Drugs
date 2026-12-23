import {useEffect, useState} from "react";

/** Whether what is in it is taller than it. */
export const useScrolls = (element: HTMLElement | null) => {
    const [isScrolling, setIsScrolling] = useState(false);
    useEffect(() => {
        if (!element) return;
        const measure = () => setIsScrolling(element.scrollHeight > element.clientHeight + 1);
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        if (element.firstElementChild) observer.observe(element.firstElementChild);
        return () => observer.disconnect();
    }, [element]);
    return isScrolling;
};
