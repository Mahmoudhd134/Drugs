import {vi} from "vitest";

/** The closest of the element and its parents that isn't drawn: only inline styles and attributes count, as no css is loaded here. */
const isDrawn = (element: Element | null): boolean =>
    !element || (getComputedStyle(element).display !== "none" && isDrawn(element.parentElement));

/**
 * What the parts of `src/ui` ask the browser and jsdom doesn't have, since it lays nothing out: an observer of sizes (nothing
 * ever changes its size), whether an element is seen, running animations (none) and the page's scrolling. For every test that
 * draws a trial clinic's frame. `scroll.to(y)` is the person scrolling, `scroll.top()` where the page is now.
 */
export const installLayout = () => {
    vi.stubGlobal("ResizeObserver", class {
        observe() {}
        unobserve() {}
        disconnect() {}
    });
    Element.prototype.checkVisibility ??= function (this: Element) {
        return this.isConnected && isDrawn(this) && getComputedStyle(this).visibility !== "hidden";
    };
    Element.prototype.getAnimations ??= () => [];

    let top = 0;
    Object.defineProperty(window, "scrollY", {get: () => top, configurable: true});
    const scrollTo = (x?: number | ScrollToOptions, y?: number) => {
        top = typeof x === "object" ? x.top ?? top : y ?? 0;
    };
    vi.spyOn(window, "scrollTo").mockImplementation(scrollTo as typeof window.scrollTo);
    return {
        top: () => top,
        to: (y: number) => {
            top = y;
        },
    };
};
