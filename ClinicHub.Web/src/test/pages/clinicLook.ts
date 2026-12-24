import {read} from "./foundation.tsx";

/** What a root of `src/ui` has in force, for the tests of a clinic's look: no css is loaded here, so it is read from the root itself. */

export const clinicRoot = () => {
    const root = document.querySelector<HTMLElement>("[data-clinic-ui]");
    if (!root) throw new Error("no clinic's root on the page");
    return root;
};

/** The value of a name in the root's own css, by day or at night; null when the root has no css of its own (a look from the files). */
export const valueIn = (root: HTMLElement, name: string, time: "day" | "night" = "day") => {
    const css = root.querySelector(":scope > style")?.textContent;
    if (!css) return null;
    const [day, night = ""] = css.split("@media");
    return new RegExp(`--${name}: ([^;]+);`).exec(time === "day" ? day : night)?.[1] ?? null;
};

/** The theme and the clinic's own colour that a root has now; null: the theme's colour. */
export const lookOf = (root = clinicRoot()) => ({theme: root.dataset.clinicUi!.split("-")[0], colour: valueIn(root, "brand")});

/** «The look has changed», written out from docs/features/foundation/tech.md. */
export const CHANGED = {
    ar: (clinic: string) => `تغيّر شكل «${clinic}». كل الأزرار في مكانها.`,
    en: (clinic: string) => `The look of “${clinic}” has changed. Every button is where it was.`,
};
/** The places that say it now. */
export const saysChanged = () => [...document.querySelectorAll<HTMLElement>("[role=status]")].filter(({textContent}) =>
    /تغيّر شكل|has changed/.test(read(textContent)));
