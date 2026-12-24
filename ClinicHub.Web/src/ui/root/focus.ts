/** It is in the page, seen, and not stopped. */
export const canTake = (element: Element | null | undefined): element is HTMLElement =>
    element instanceof HTMLElement && element !== document.body && element.isConnected && !element.closest("[inert]") &&
    element.checkVisibility({visibilityProperty: true});

/** What the focus goes back to: `opener`, and when that is gone the page's heading, else the page. Never nothing. */
export const placeToReturn = (opener: Element | null): HTMLElement | null => {
    if (canTake(opener)) return opener;
    const page = document.querySelector("[data-clinic-ui] main");
    const place = [page?.querySelector("h1"), page].find(canTake);
    if (place && !place.hasAttribute("tabindex")) place.tabIndex = -1;
    return place ?? null;
};

/**
 * Gives the focus back when `from` closed, once the page has settled: what opened it may have gone in the same step, and the
 * focus may already be in what came in its place. Then it stays there.
 */
export const returnFocus = (from: Element | null, opener: Element | null, isBack: () => boolean = () => false) => queueMicrotask(() => {
    const active = document.activeElement;
    const isLost = !active || active === document.body || !!from?.contains(active);
    if (isLost && !isBack()) placeToReturn(opener)?.focus({preventScroll: true});
});

const FIELDS = ["input:not([type=hidden])", "textarea", "select", "[role=combobox]", "[role=radio]", "[role=switch]", "[role=checkbox]", "[role=spinbutton]"];

export const firstFieldIn = (area: Element): HTMLElement | undefined =>
    [...area.querySelectorAll(FIELDS.join())].find((field): field is HTMLElement =>
        canTake(field) && field.tabIndex >= 0 && !field.closest("[aria-hidden=true]") && !field.matches(":disabled"));

/** The first thing in it that Tab stops at. */
export const firstStopIn = (area: Element): HTMLElement | undefined =>
    [area, ...area.querySelectorAll("button, a[href], input, select, textarea, [tabindex]")].find((stop): stop is HTMLElement =>
        canTake(stop) && stop.tabIndex >= 0 && !stop.matches(":disabled") && !stop.closest("[aria-hidden=true]"));

export const isTypedIn = (element: Element | null) =>
    element instanceof HTMLElement && (element.isContentEditable || element.matches("textarea, input:not([type=checkbox], [type=radio], [type=button])"));
