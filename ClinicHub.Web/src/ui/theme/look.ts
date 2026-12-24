import {block, lookCss} from "./css.ts";
import {derive, type DerivedTheme, type FixedValues, type Mode, type ThemeChoices} from "./derive.ts";
import fixed from "./fixed.json";
import nabd from "./looks/nabd.json";
import nasim from "./looks/nasim.json";

export const FIXED: FixedValues & Record<"tablet" | "phone", Record<string, string>> & { tabletBelow: number; phoneBelow: number } = fixed;

const THEMES = {nasim: nasim as ThemeChoices, nabd: nabd as ThemeChoices};
/** The looks that come with the app (looks/). */
export type ThemeName = keyof typeof THEMES;
export const isThemeName = (name: unknown): name is ThemeName => Object.keys(THEMES).some(theme => theme === name);

/** What is chosen; every shade is worked out from it here, never kept. `colour`: `#RRGGBB`, null = the theme's own. */
export type LookChoice = { theme: ThemeName; colour: string | null };
export const ownColour = (theme: ThemeName) => THEMES[theme].colour;

/** A colour with no hue at all: the bars and the ground are plain greys. */
export const NO_HUE = "#808080";

const worked = new Map<string, DerivedTheme>();
export const shadesOf = ({theme, colour}: LookChoice): DerivedTheme => {
    const choices = {...THEMES[theme], colour: colour ?? ownColour(theme)};
    const key = `${theme} ${choices.colour}`;
    const shades = worked.get(key) ?? derive(choices, FIXED);
    worked.set(key, shades);
    return shades;
};

/** One time of day and one screen, whatever the device is: for a preview. */
export type Held = { mode: Mode; size: "computer" | "phone" };

/** The root's name, and its css when no file has it. */
export const rootLook = (choice: LookChoice, held?: Held): { name: string; css?: string } => {
    const {theme, colour} = choice;
    if (!colour && !held) return {name: theme};
    const name = [theme, colour?.slice(1).toLowerCase(), held?.mode, held?.size].filter(Boolean).join("-");
    // Twice, to win over the values of the files, also those inside a media query
    const selector = `[data-clinic-ui][data-clinic-ui="${name}"]`;
    const shades = shadesOf(choice);
    if (!held) return {name, css: lookCss(selector, shades)};
    return {
        name,
        css: `${selector} {\n  color-scheme: ${held.mode};\n}\n` + block(selector, {
            ...FIXED.both, ...held.size === "phone" && {...FIXED.tablet, ...FIXED.phone},
            ...FIXED[held.mode], ...shades.both, ...shades[held.mode],
        }),
    };
};
