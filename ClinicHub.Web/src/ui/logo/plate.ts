import {contrast} from "../theme/derive.ts";
import {FIXED} from "../theme/look.ts";

export type Plate = "light" | "dark";

/** A point of a logo is seen from this contrast with its plate on. */
const SEEN_FROM = 2;
/** With less than this part of it seen on white, a logo is a light one. */
const LEAST_SEEN = .2;
/** With less than this part of it see-through, a picture brings its own background. */
const LEAST_CLEAR = .02;
/** Enough points to judge a logo by. */
const SIDE = 48;

const hexOver = (pixels: Uint8ClampedArray, at: number, plate: string) =>
    "#" + [0, 1, 2].map(part => {
        const [ink, under, alpha] = [pixels[at + part], parseInt(plate.slice(1 + part * 2, 3 + part * 2), 16), pixels[at + 3] / 255];
        return Math.round(ink * alpha + under * (1 - alpha)).toString(16).padStart(2, "0");
    }).join("");

/** White under every logo that can be seen on it, the dark plate under one that can't. `pixels`: red, green, blue and alpha of each point. */
export const plateOf = (pixels: Uint8ClampedArray): Plate => {
    const [white, dark] = [FIXED.both["logo-plate"], FIXED.both["logo-plate-dark"]];
    let [drawn, onWhite, onDark] = [0, 0, 0];
    for (let at = 0; at < pixels.length; at += 4) {
        // A nearly clear point is no part of the drawing
        if (pixels[at + 3] < 26) continue;
        drawn++;
        if (contrast(hexOver(pixels, at, white), white) >= SEEN_FROM) onWhite++;
        if (contrast(hexOver(pixels, at, dark), dark) >= SEEN_FROM) onDark++;
    }
    const clear = 1 - drawn / (pixels.length / 4);
    return clear >= LEAST_CLEAR && onWhite < drawn * LEAST_SEEN && onDark > onWhite ? "dark" : "light";
};

/** The plate of a picture that has loaded; white when the browser can't read its points. */
export const plateFor = (image: HTMLImageElement): Plate => {
    try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = SIDE;
        const drawing = canvas.getContext("2d");
        if (!drawing) return "light";
        drawing.drawImage(image, 0, 0, SIDE, SIDE);
        return plateOf(drawing.getImageData(0, 0, SIDE, SIDE).data);
    } catch {
        return "light";
    }
};
