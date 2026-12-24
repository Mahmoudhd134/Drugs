/**
 * node src/ui/theme/check.mjs
 * Proves the calculation on the example colours, every look here, and more than 1,000 colours with white, black and greys,
 * both top bars, day and night (about 15 seconds): no text under 4.5 to 1, no edge or mark under 3 to 1, no main button too
 * close to a meaning colour, no clear colour turned neutral, and the right sentence. Also that every look has the shape of
 * theme.schema.json, that ui.css brings each one, and that every font file is there.
 */
import {existsSync, readdirSync, readFileSync} from "node:fs";
import {APART, derive, GREY_BELOW, lch, measure, room} from "./derive.ts";

const at = path => new URL(path, import.meta.url);
const json = path => JSON.parse(readFileSync(at(path), "utf8"));
const fixed = json("fixed.json");
let failures = 0;
const fail = message => {
    if (++failures <= 12) console.log("FAIL", message);
};
const themeOf = (colour, topBar = "light") => derive({colour, topBar, corners: "medium", font: "readex-pro"}, fixed);
const lowest = {};

const test = (name, theme, colour) => {
    for (const mode of ["light", "dark"]) {
        for (const {fg, bg, min, ratio} of measure(theme, mode, fixed)) {
            if (!(ratio >= min)) fail(`${name} ${mode} ${fg} on ${bg} ${ratio.toFixed(2)} < ${min}`);
            if (!lowest[min] || ratio < lowest[min][0]) lowest[min] = [ratio, name, mode, fg, bg];
        }
        for (const token of Object.keys(APART[mode])) {
            const {margin, what, eye} = room(token, theme[mode][token], mode, fixed);
            if (!(margin >= 0)) fail(`${name} ${mode} ${token} too close to ${what} (${eye}) by ${(-margin).toFixed(1)}`);
        }
        if (theme.result.kind !== "neutral" && lch(theme[mode].main)[1] < Math.min(.018, lch(colour)[1] * .7)) fail(`${name} ${mode} clear colour became neutral`);
    }
    if ((lch(colour)[1] < GREY_BELOW) !== (theme.result.kind === "neutral")) fail(`${name} wrong sentence`);
};

const EXAMPLES = [["#07495D", "as-given"], ["#00E3FF", "adjusted"], ["#C8102E", "close", "danger"], ["#808080", "neutral"], ["#001F3F", "adjusted"],
    ["#FFFFFF", "neutral"], ["#000000", "neutral"]];
for (const [colour, kind, near = null] of EXAMPLES) {
    const {result} = themeOf(colour);
    if (result.kind !== kind || result.near !== near) fail(`${colour}: ${result.kind} ${result.near}, expected ${kind} ${near}`);
}
/** What of the schema a look breaks: only the words theme.schema.json uses. */
const wrongIn = (value, schema, place) => {
    if (schema.oneOf) return schema.oneOf.some(one => wrongIn(value, one, place).length === 0) ? [] : [`${place} fits nothing`];
    const type = value === null ? "null" : Number.isInteger(value) ? "integer" : typeof value;
    if (schema.type && schema.type !== type) return [`${place} is no ${schema.type}`];
    return [
        ...("const" in schema && value !== schema.const ? [`${place} is not ${schema.const}`] : []),
        ...(schema.enum && !schema.enum.includes(value) ? [`${place} "${value}" is none of ${schema.enum.join(", ")}`] : []),
        ...(schema.pattern && !new RegExp(schema.pattern).test(value) ? [`${place} "${value}" is written wrongly`] : []),
        ...(schema.minLength && value.length < schema.minLength ? [`${place} is empty`] : []),
        ...(schema.minimum && value < schema.minimum ? [`${place} is under ${schema.minimum}`] : []),
        ...(schema.required ?? []).filter(name => !(name in value)).map(name => `${place} has no ${name}`),
        ...(type === "object" ? Object.entries(value).flatMap(([name, part]) => schema.properties[name] ? wrongIn(part, schema.properties[name], `${place} ${name}`) : [`${place} knows no ${name}`]) : []),
    ];
};
const schema = json("theme.schema.json");
const files = readdirSync(at("looks/")).filter(name => name.endsWith(".json"));
const brought = [...readFileSync(at("../ui.css"), "utf8").matchAll(/@import "\.\/theme\/looks\/([\w-]+)\.css"/g)].map(([, name]) => `${name}.json`);
for (const file of files.filter(name => !brought.includes(name))) fail(`${file} isn't imported in ui.css`);
for (const file of brought.filter(name => !files.includes(name))) fail(`${file} is imported in ui.css and isn't there`);
for (const [, url] of readFileSync(at("fixed.css"), "utf8").matchAll(/url\("(\.[^"]+)"\)/g)) if (!existsSync(at(url))) fail(`the font ${url} isn't there`);

for (const file of files) {
    const choices = json(`looks/${file}`);
    const wrong = [...wrongIn(choices, schema, file), ...(`${choices.id}.json` === file ? [] : [`${file} has the id ${choices.id}`])];
    wrong.forEach(fail);
    if (wrong.length > 0) continue;
    test(file, derive(choices, fixed), choices.colour.toLowerCase());
}

const kinds = {};
let count = 0;
const run = colour => {
    count++;
    for (const bar of ["light", "dark"]) {
        const theme = themeOf(colour, bar);
        test(colour, theme, colour);
        if (bar === "light") kinds[theme.result.kind] = (kinds[theme.result.kind] ?? 0) + 1;
    }
};
const hex = (...channels) => "#" + channels.map(c => Math.round(Math.min(255, c)).toString(16).padStart(2, "0")).join("");
for (let r = 0; r < 10; r++) for (let g = 0; g < 10; g++) for (let b = 0; b < 10; b++) run(hex(r * 255 / 9, g * 255 / 9, b * 255 / 9));
for (let i = 0; i <= 16; i++) {
    run(hex(i * 16, i * 16, i * 16));
    run(hex(i * 16, i * 16 + 4, i * 16));
}
// Quiet colours, just above and below the grey limit, which the grid above steps over
const SHIFTS = [[0, 8, 16], [16, 8, 0], [0, 16, 8], [8, 0, 16], [16, 0, 8], [8, 16, 0], [0, 16, 28], [28, 16, 0], [0, 28, 16], [16, 0, 28]];
for (let base = 20; base <= 236; base += 36) for (const [r, g, b] of SHIFTS) run(hex(base + r, base + g, base + b));
for (const colour of ["#37474f", "#3e2723", "#455a64", "#795548", "#5d4037", "#607d8b"]) run(colour);

console.log(`${count} colours, both top bars, day and night:`, kinds);
for (const [least, [ratio, ...where]] of Object.entries(lowest)) console.log(`lowest where ${least} is needed: ${ratio.toFixed(2)} (${where.join(" ")})`);
console.log(failures ? `${failures} failures` : "no failures");
process.exitCode = failures ? 1 : 0;
