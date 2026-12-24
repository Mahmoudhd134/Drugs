import {isThemeName, type LookChoice, ownColour} from "../../../ui/theme/look.ts";

/** The app's own look: what a clinic has until it chooses. */
export const OURS: LookChoice = {theme: "nasim", colour: null};

/**
 * What to draw for a choice. A theme this version doesn't know is ours, with the clinic's colour; the theme's own colour is no
 * colour chosen, so the same look is always the same choice.
 */
export const choiceOf = (chosen: { theme?: unknown; color?: unknown } | null | undefined): LookChoice => {
    if (!chosen) return OURS;
    const theme = isThemeName(chosen.theme) ? chosen.theme : OURS.theme;
    const colour = typeof chosen.color === "string" && /^#[0-9a-f]{6}$/i.test(chosen.color) ? chosen.color.toUpperCase() : null;
    return {theme, colour: colour === ownColour(theme).toUpperCase() ? null : colour};
};

export const isSameChoice = (a: LookChoice, b: LookChoice) => a.theme === b.theme && a.colour === b.colour;
