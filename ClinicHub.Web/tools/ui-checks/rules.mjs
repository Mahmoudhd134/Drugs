/** What may not be written by hand in the new pages and parts: the one list behind the css check and the lint rule. */
import {readFileSync} from "node:fs";
import {join} from "node:path";

const theme = file => readFileSync(join(import.meta.dirname, "../../src/ui/theme", file), "utf8");
const namesIn = css => [...css.matchAll(/--([\w-]+)\s*:/g)].map(match => match[1]);

/** Every value name there is, `ring`, which an area sets to its own focus colour, what Base UI measures for a list that opens, the height of the strip of a trial copy (src/ui/root/screenTop.ts), and what the frame takes at the end of the screen (src/ui/frame/useFrameEnd.ts). */
export const NAMES = new Set([...namesIn(theme("fixed.css")), ...namesIn(theme("looks/nasim.css")), "ring", "anchor-width", "available-width", "available-height", "trial-strip-height", "frame-end-height"]);

/** Every colour CSS knows by name. */
const COLOURS = "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgr[ae]y darkgreen darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategr[ae]y darkturquoise darkviolet deeppink deepskyblue dimgr[ae]y dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gr[ae]y green greenyellow honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgr[ae]y lightgreen lightpink lightsalmon lightseagreen lightskyblue lightslategr[ae]y lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategr[ae]y snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen".split(" ").join("|");

const RULES = [
    ["colour by hand", /#(?!0000(?![\w-]))[0-9a-f]{3,8}\b(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\(\s*[\d.]/gi],
    ["named colour", new RegExp(`(?:color|background[\\w-]*|fill|stroke|border[\\w-]*|outline|shadow|image)\\s*:\\s*[^;]*(?<![\\w-])(?:${COLOURS})(?![\\w-])`, "gi")],
    ["size by hand", /(?<![\w-])(?!0px)\d*\.?\d+(?:px|r?em|pt|pc|[cm]m|in|r?lh|r?ex|r?cap|r?ic|cq(?:[whib]|min|max))\b/g],
    ["time by hand", /(?<![\w-])(?!0s\b)\d*\.?\d+m?s\b/g],
    ["font by hand", /font-family\s*:(?!\s*(?:var\(--font\)|inherit))[^;]+|(?<![\w-])font\s*:(?!\s*inherit)(?![^;]*var\(--font\))[^;]+/g],
    ["weight by hand", /font-weight\s*:\s*(?:\d+|bold|light)/g],
    ["side, not start or end", /(?<![\w-])(?:(?:margin|padding|border|scroll-margin|scroll-padding)-(?:left|right)(?![a-z])|(?:text-align|float|clear)\s*:\s*(?:left|right)\b|(?:transform-origin|perspective-origin|object-position|background(?:-position(?:-x)?)?)\s*:\s*[^;]*(?<![\w-])(?:left|right)(?![\w-])|(?:left|right)\s*:|border-(?:top|bottom)-(?:left|right)-radius)/g],
    ["gradient or blur", /(?:linear|radial|conic)-gradient\(|\bblur\(/g],
];

/** The faults of a piece of css: `[what, the text]`. Names set in the same file (`own`) count as known. */
export const faultsOf = (css, own = new Set()) => {
    // A width in a media query is a plain number, and a comment is no style
    const text = css.replace(/\/\*[\s\S]*?\*\//g, comment => comment.replace(/[^\n]/g, " ")).replace(/@media[^{]*/g, query => query.replace(/[^\n]/g, " "))
        // The empty start values Tailwind registers with a shadow name are its own
        .replace(/@property --tw-[^}]*\}/g, block => block.replace(/[^\n]/g, " "))
        // Both upper or both lower corners alike are no side
        .replace(/border-(top|bottom)-left-radius\s*:\s*([^;]+);\s*border-\1-right-radius\s*:\s*\2;/g, both => both.replace(/[^\n]/g, " "));
    const faults = RULES.flatMap(([what, pattern]) => [...text.matchAll(pattern)].map(match => ({what, text: match[0].trim(), at: match.index})));
    for (const match of text.matchAll(/var\(\s*--([\w-]+)/g))
        if (!NAMES.has(match[1]) && !own.has(match[1]) && !match[1].startsWith("tw-")) faults.push({what: "unknown name", text: `--${match[1]}`, at: match.index});
    return faults.sort((a, b) => a.at - b.at);
};

/** What the code may not say in a class or a style. A sheet of css may: it has a breath and the layers inside a part. */
const DRAWING = [
    ["layer by hand", /(?<![\w-])z-index\s*:\s*-?(?:[2-9]|\d{2,})(?![\w.])/g],
    ["see-through by hand", /(?<![\w-])opacity\s*:\s*(?!(?:0|1|0%|100%)\s*(?:;|$))[\d.]+%?/g],
    ["line height by hand", /line-height\s*:\s*[\d.]+/g],
    ["part of the screen by hand", /(?<![\w.-])(?!100(?:[dls]?v[hw]|vmax)\b)[\d.]+[dls]?v(?:[hwib]|min|max)\b/g],
    ["see-through by hand", /\bcolor-mix\(/g],
    ["size by hand", /font-size\s*:\s*[\d.]+%/g],
    ["side, not start or end", /(?<![\w-])translate(?:X|3d)?\((?!\s*0(?:px|%)?\s*[,)])[^)]*\)?/g],
    ["side, not start or end", /transform-origin\s*:\s*(?:0|100%)(?![\w.])/g],
];
/** A short form that names the left and the right one: `margin: 0 var(--space-4) 0 0`. */
const SHORT = /(?<![\w-])(margin|padding|inset|border-(?:width|style|color|radius)|scroll-(?:margin|padding))\s*:\s*([^;}]+)/g;
const wordsOf = text => text.trim().match(/(?:[^\s(]|\((?:[^()]|\([^()]*\))*\))+/g) ?? [];
const sidesOf = css => [...css.matchAll(SHORT)].filter(([, name, value]) => {
    const [first, second = first, third = first, fourth = second] = wordsOf(value.split("/")[0]);
    // Corners go round from the upper left one, sides from the top
    return name === "border-radius" ? first !== second || third !== fourth : second !== fourth;
}).map(match => ({what: "side, not start or end", text: match[0].trim(), at: match.index}));

export const faultsOfDrawing = css => [
    ...faultsOf(css),
    ...sidesOf(css),
    ...DRAWING.flatMap(([what, pattern]) => [...css.matchAll(pattern)].map(match => ({what, text: match[0].trim(), at: match.index}))),
];

export const ownNames = css => new Set(namesIn(css));
