import {isThemeName, type LookChoice} from "../../../ui/theme/look.ts";
import {choiceOf} from "./choice.ts";
import {readItem, writeItem} from "./storage.ts";

/** The shape of what is kept. Another one is as good as nothing. */
const VERSION = 1;

/** A look this device kept: the theme and the colour, nothing else. Null when there is none, or it can't be trusted. */
export const readLook = (key: string): LookChoice | null => {
    try {
        const {v, theme, color} = JSON.parse(readItem(key) ?? "null");
        if (v !== VERSION || !isThemeName(theme)) return null;
        const choice = choiceOf({theme, color});
        return color === null || choice.colour === color ? choice : null;
    } catch {
        return null;
    }
};
export const keepLook = (key: string, {theme, colour}: LookChoice) => writeItem(key, JSON.stringify({v: VERSION, theme, color: colour}));
