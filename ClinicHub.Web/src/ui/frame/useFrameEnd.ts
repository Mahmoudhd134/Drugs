import {useLayoutEffect} from "react";

/**
 * How much of the screen's end the frame's own things take (the bottom bar or the main button, the return strip, the
 * on-screen keyboard), for what lies over the page from outside the frame: `var(--frame-end-height, 0px)`. The variable
 * exists only while a frame does.
 */
export const useFrameEnd = (height: number) => {
    useLayoutEffect(() => {
        const {style} = document.documentElement;
        style.setProperty("--frame-end-height", `${height}px`);
        return () => void style.removeProperty("--frame-end-height");
    }, [height]);
};
