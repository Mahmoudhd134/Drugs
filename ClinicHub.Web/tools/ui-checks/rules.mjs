/** What may not be written by hand in the new pages and parts: the one list behind the css check and the lint rule. */
import {readFileSync} from "node:fs";

const theme = file => readFileSync(new URL(`../../src/ui/theme/${file}`, import.meta.url), "utf8");
const namesIn = css => [...css.matchAll(/--([\w-]+)\s*:/g)].map(match => match[1]);

/** Every value name there is, `ring`, which an area sets to its own focus colour, and what Base UI measures for a list that opens. */
export const NAMES = new Set([...namesIn(theme("fixed.css")), ...namesIn(theme("looks/nasim.css")), "ring", "anchor-width", "available-width", "available-height"]);

const RULES = [
    ["colour by hand", /#[0-9a-f]{3,8}\b(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\(\s*[\d.]/gi],
    ["named colour", /(?:color|background|fill|stroke|border[\w-]*|outline)\s*:\s*[^;]*\b(?:white|black|red|green|blue|gr[ae]y|orange|yellow|purple|pink)\b/gi],
    ["size by hand", /(?<![\w-])(?!0px)\d*\.?\d+(?:px|rem|em|pt)\b/g],
    ["time by hand", /(?<![\w-])(?!0s\b)\d*\.?\d+m?s\b/g],
    ["font by hand", /font-family\s*:(?!\s*(?:var\(--font\)|inherit))[^;]+/g],
    ["weight by hand", /font-weight\s*:\s*(?:\d+|bold)/g],
    ["side, not start or end", /(?<![\w-])(?:(?:margin|padding|border|scroll-margin|scroll-padding)-(?:left|right)\b|(?:text-align|float|clear)\s*:\s*(?:left|right)\b|(?:left|right)\s*:|border-(?:top|bottom)-(?:left|right)-radius)/g],
    ["gradient or blur", /(?:linear|radial|conic)-gradient\(|\bblur\(/g],
];

/** The faults of a piece of css: `[what, the text]`. Names set in the same file (`own`) count as known. */
export const faultsOf = (css, own = new Set()) => {
    // A width in a media query is a plain number, and a comment is no style
    const text = css.replace(/\/\*[\s\S]*?\*\//g, comment => comment.replace(/[^\n]/g, " ")).replace(/@media[^{]*/g, query => query.replace(/[^\n]/g, " "))
        // The empty start values Tailwind registers with a shadow name are its own
        .replace(/@property --tw-[^}]*\}/g, block => block.replace(/[^\n]/g, " "));
    const faults = RULES.flatMap(([what, pattern]) => [...text.matchAll(pattern)].map(match => ({what, text: match[0].trim(), at: match.index})));
    for (const match of text.matchAll(/var\(\s*--([\w-]+)/g))
        if (!NAMES.has(match[1]) && !own.has(match[1]) && !match[1].startsWith("tw-")) faults.push({what: "unknown name", text: `--${match[1]}`, at: match.index});
    return faults.sort((a, b) => a.at - b.at);
};
export const ownNames = css => new Set(namesIn(css));
