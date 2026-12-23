/**
 * node src/ui/theme/build.mjs [--check]
 * Writes fixed.css, one css file beside every look, and names.css (the names as Tailwind knows them). Run it after changing
 * any json here or the calculation. With --check it writes nothing and fails when a file differs from what it would write.
 */
import {readdirSync, readFileSync, writeFileSync} from "node:fs";
import {derive} from "./derive.ts";

const at = path => new URL(path, import.meta.url);
const read = path => readFileSync(at(path), "utf8").replace(/\r\n/g, "\n");
const json = path => JSON.parse(read(path));
const block = (selector, values) => `${selector} {\n${Object.entries(values).map(([name, value]) => `  --${name}: ${value};\n`).join("")}}\n`;
const media = (query, css) => `@media (${query}) {\n${css}}\n`;
const NIGHT = "prefers-color-scheme: dark";

// Everything is in force only under this attribute: never on the whole document, where today's pages live
const ROOT = "[data-clinic-ui]";
const rootOf = look => `[data-clinic-ui="${look}"]`;

const fixed = json("fixed.json");
const looks = readdirSync(at("looks/")).filter(file => file.endsWith(".json")).map(file => file.replace(".json", ""));
const derived = Object.fromEntries(looks.map(look => [look, derive(json(`looks/${look}.json`), fixed)]));

const RANGES = {
    arabic: "U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FEFC",
    latin: "U+0000-00FF,U+2000-200B,U+2012-206F,U+20AC,U+2212",
};
const fontFaces = (family, file, weights) => Object.entries(RANGES).map(([script, range]) =>
    `@font-face {\n  font-family: "${family}";\n  src: url("./fonts/${file}-${script}-wght-normal.woff2") format("woff2");\n` +
    `  font-weight: ${weights};\n  font-display: swap;\n  unicode-range: ${range};\n}\n`).join("");

const fixedCss = "/* Written by build.mjs from fixed.json. Do not edit. What each name is for: names.md */\n" +
    fontFaces("Readex Pro", "readex-pro", "160 700") + fontFaces("Rubik", "rubik", "300 900") +
    `${ROOT} {\n  color-scheme: light dark;\n}\n` + block(ROOT, {...fixed.both, ...fixed.light}) +
    media(NIGHT, block(ROOT, fixed.dark)) +
    media(`max-width: ${fixed.tabletBelow - 1}px`, block(ROOT, fixed.tablet)) +
    media(`max-width: ${fixed.phoneBelow - 1}px`, block(ROOT, fixed.phone));

const lookCss = look => `/* Written by build.mjs from ${look}.json. Do not edit. */\n` +
    block(rootOf(look), {...derived[look].both, ...derived[look].light}) + media(NIGHT, block(rootOf(look), derived[look].dark));

/** Tailwind's own names, each pointing at one of ours. Nothing else is defined, so nothing else can be used. */
const namesCss = () => {
    const [look] = Object.values(derived);
    const all = Object.keys({...look.both, ...look.light, ...fixed.both, ...fixed.light});
    const pick = prefix => all.filter(name => name.startsWith(prefix)).map(name => [name.slice(prefix.length), name]);
    const colours = [...Object.keys(look.light), ...Object.keys(fixed.light).filter(name => !name.startsWith("shade")),
        "call", "on-call", "call-edge", "logo-plate", "logo-plate-dark"];
    const sizes = ["target", "control", "control-big", "control-line", "icon", "tile", "letter", "row-list", "row-setting", "bar-height",
        "page-top", "row-strip", "bottom-bar", "edge-width", "focus-width", "focus-gap"];
    const map = (space, entries) => entries.map(([short, name]) => `  --${space}-${short}: var(--${name});\n`).join("");
    return "/* Written by build.mjs. Do not edit. The names a class may use: bg-surface, p-4, h-control, rounded-inner, text-body… */\n" +
        "@theme inline reference {\n  --*: initial;\n" +
        `  --breakpoint-tablet: ${fixed.phoneBelow}px;\n  --breakpoint-computer: ${fixed.tabletBelow}px;\n` +
        map("color", colours.map(name => [name, name])) +
        map("text", pick("text-")) + map("leading", pick("line-")) + map("font-weight", pick("weight-")) +
        "  --spacing-0: 0px;\n" +
        map("spacing", [...pick("space-"), ...sizes.map(name => [name, name])]) +
        map("container", [...pick("width-"), ["measure", "measure"]]) +
        map("radius", pick("radius-")) + map("shadow", pick("shadow-")) +
        map("transition-duration", pick("time-")) + map("ease", pick("ease-")) + map("z-index", pick("layer-")) +
        "}\n";
};

const files = {"fixed.css": fixedCss, "names.css": namesCss(), ...Object.fromEntries(looks.map(look => [`looks/${look}.css`, lookCss(look)]))};

const current = path => {
    try {
        return read(path);
    } catch {
        return null;
    }
};
if (process.argv.includes("--check")) {
    const stale = Object.keys(files).filter(path => current(path) !== files[path]);
    for (const path of stale) console.error(`src/ui/theme/${path} is not what build.mjs writes: run npm run build:theme`);
    if (stale.length === 0) console.log("The theme's css files are up to date");
    process.exitCode = stale.length > 0 ? 1 : 0;
} else {
    for (const [path, css] of Object.entries(files)) writeFileSync(at(path), css);
    for (const look of looks) console.log(look, derived[look].result.kind, derived[look].light.main, derived[look].dark.main);
}
