import {createHash} from "node:crypto";
import fixedJson from "./fixed.json";
import type {DerivedTheme, FixedValues, Mode} from "./derive.ts";

/** Helpers of the calculation's tests: nothing here uses the calculation itself. */
export const fixed = fixedJson as unknown as FixedValues;
export const MODES: readonly Mode[] = ["light", "dark"];

const sorted = (values: object) => Object.fromEntries(Object.entries(values).sort(([a], [b]) => (a < b ? -1 : 1)));
/** The theme with its names in alphabetical order: the order they are worked out in says nothing. */
export const inOrder = (theme: DerivedTheme) =>
    ({light: sorted(theme.light), dark: sorted(theme.dark), both: sorted(theme.both), result: sorted(theme.result)});
export const hashOf = (theme: DerivedTheme) => createHash("sha256").update(JSON.stringify(inOrder(theme))).digest("hex").slice(0, 12);

/** WCAG 2 contrast, written apart from the calculation's own. */
export const wcagContrast = (a: string, b: string) => {
    const luminance = (hex: string) => {
        const [r, g, blue] = [1, 3, 5].map(at => {
            const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
            return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
        });
        return .2126 * r + .7152 * g + .0722 * blue;
    };
    const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (light + .05) / (dark + .05);
};

const PAGE = ["surface", "surface-quiet", "ground", "sunk", "main-soft", "main-soft-strong"];
const on = (least: number, name: string, places: readonly string[]) => places.map(place => ({name, place, least}));
/** The pairs names.md calls safe in every theme, day and night. */
export const SAFE_PAIRS = [
    ...["ink", "ink-soft", "main-ink"].flatMap(name => on(4.5, name, PAGE)),
    ...on(4.5, "ink", ["danger-soft", "paid-soft", "owed-soft", "caller-soft"]),
    ...["paid", "caller", "owed", "danger"].flatMap(name => on(4.5, `${name}-ink`, [`${name}-soft`, "surface", "surface-quiet", "ground"])),
    ...["main", "paid", "caller", "danger"].flatMap(name => on(4.5, `on-${name}`, [name, `${name}-hover`, `${name}-press`])),
    ...on(4.5, "on-call", ["call"]), ...on(4.5, "on-brand", ["brand"]), ...on(4.5, "on-bar", ["bar"]), ...on(4.5, "on-bar-soft", ["bar"]),
    ...on(4.5, "on-bar-lift", ["bar-lift"]), ...on(4.5, "on-bar-count", ["bar-count"]),
    ...["edge", "main-edge", "main", "paid", "caller", "danger"].flatMap(name => on(3, name, ["surface", "surface-quiet", "ground"])),
    ...["paid", "caller", "owed", "danger"].flatMap(name => on(3, `${name}-edge`, ["surface", "surface-quiet"])),
    ...on(3, "main-edge", ["main-soft", "main-soft-strong"]),
    ...on(3, "focus", [...PAGE, "ground-top", "caller-soft"]),
    ...on(3, "bar-focus", ["bar"]), ...on(3, "call-edge", ["call"]),
];

/** The pairs of this theme that are not readable or visible enough. */
export const unreadable = (theme: DerivedTheme) => MODES.flatMap(mode => {
    const values: Record<string, string> = {...fixed.both, ...fixed[mode], ...theme[mode]};
    return SAFE_PAIRS.filter(({name, place, least}) => !(wcagContrast(values[name], values[place]) >= least))
        .map(({name, place}) => `${mode}: ${name} on ${place}`);
});
