import {execFile, execFileSync, spawnSync} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {beforeAll, describe, expect, test} from "vitest";
import postcss, {type AtRule, type Root, type Rule} from "postcss";
import {compile} from "@tailwindcss/node";

// The css of the parts and the css of today's pages, built as Vite builds them (docs/design/ui-parts.md § For all parts)

const oldPagesPath = "../../eslint/oldPages.js";
type Source = { base: string; pattern: string; negated: boolean };
const oxide = "@tailwindcss/oxide";
const {Scanner} = await import(/* @vite-ignore */ oxide) as { Scanner: new (options: { sources: Source[] }) => { scan: () => string[] } };

/** The css of a sheet with the classes its sources name; `more`: sources after the sheet's own; `src`: a folder read in the place of src, by the sheet's own sources alone. */
const build = async (file: string, more: Source[] = [], src?: string) => {
    const base = path.resolve(path.dirname(file));
    const compiler = await compile(fs.readFileSync(file, "utf8"), {base, onDependency: () => undefined});
    const roots = src || compiler.root === "none" ? [] : [compiler.root === null ? {base: path.resolve("."), pattern: "**/*", negated: false} : {...compiler.root, negated: false}];
    const own = compiler.sources.map(source => ({...source, base: path.join(src ?? path.resolve("src"), path.relative(path.resolve("src"), source.base))}));
    return compiler.build(new Scanner({sources: [...roots, ...own, ...more]}).scan().sort());
};
/** The rules of a sheet by the class each is for. */
const classesOf = (css: string) => {
    const found = new Map<string, string>();
    postcss.parse(css).walkRules(/^\.[\w-]+$/, rule => void found.set(rule.selector.slice(1), rule.toString()));
    return found;
};
const inside = (node: { parent?: unknown }): AtRule[] => {
    const parent = node.parent as (AtRule | Root | Rule | undefined);
    return !parent || parent.type === "root" ? [] : [...(parent.type === "atrule" ? [parent as AtRule] : []), ...inside(parent)];
};
/** In another rule, at any depth: that rule is looked at itself. */
const isNested = ({parent}: { parent?: unknown }): boolean => {
    const around = parent as (AtRule | Root | Rule | undefined);
    return around !== undefined && around.type !== "root" && (around.type === "rule" || isNested(around));
};
const PARTS = "[data-clinic-ui";
/** What of a sheet reaches outside the parts' attribute. */
const outsideOfParts = (css: string) => {
    const found: string[] = [];
    postcss.parse(css).walkRules(rule => {
        // Tailwind's own start values, for a browser that doesn't know @property: names of its own, which nothing of today reads there
        if (rule.nodes.every(node => node.type === "decl" && node.prop.startsWith("--tw-"))) return;
        if (isNested(rule) || inside(rule).some(({name}) => name === "keyframes")) return;
        for (const selector of rule.selectors) if (!selector.trim().startsWith(PARTS)) found.push(selector);
    });
    return found;
};
const namesOf = (css: string, atRule: string) => {
    const names: string[] = [];
    postcss.parse(css).walkAtRules(atRule, ({params}) => void names.push(params));
    return names;
};
const familiesOf = (css: string) => {
    const families = new Set<string>();
    postcss.parse(css).walkAtRules("font-face", face => face.walkDecls("font-family", ({value}) => void families.add(value.replace(/["']/g, ""))));
    return [...families];
};

describe("the css of the parts and of today's pages @area:ux", () => {
    let parts = "";
    let app = "";
    beforeAll(async () => {
        [parts, app] = await Promise.all([build("src/ui/ui.css"), build("src/index.css")]);
    });

    test("today's css is the one it would be without the parts, their gallery and the tests @LOOK-040", async () => {
        const without = (base: string, pattern = "**/*"): Source => ({base: path.resolve(base), pattern, negated: true});
        const alone = await build("src/index.css", [without("src/ui"), without("e2e"), without("src", "**/*.test.*"), without("src/test"), without("eslint"), without("tools")]);
        const lines = new Set(alone.split("\n"));
        expect(app.split("\n").filter(line => !lines.has(line))).toEqual([]);
        // Not blind: a class that only a part would name is seen
        expect(app).not.toContain("rounded-inner");
        expect(parts).toContain("rounded-inner");
    });

    test("a class that no part uses works on a new page, with our value, and no class of a new page is in today's css @LOOK-032", async () => {
        const {default: oldPages} = await import(/* @vite-ignore */ oldPagesPath) as { default: string[] };
        const root = fs.mkdtempSync(path.join(os.tmpdir(), "clinichub-pages-"));
        const write = (file: string, name: string) => {
            fs.mkdirSync(path.dirname(path.join(root, file)), {recursive: true});
            fs.writeFileSync(path.join(root, file), `export const A = () => <div className={cx("${name}")}/>;\n`);
        };
        try {
            // Nothing else is there: no part names one of these
            const wanted = {
                "src/features/newModule/pages/NewPage.tsx": "p-10", "src/features/newModule/components/list/Line.tsx": "rounded-inner", "src/features/newModule/look.ts": "gap-12",
                "src/app/NewLayout.tsx": "ps-12", "src/components/newThing/NewThing.tsx": "bg-paid-soft",
            };
            for (const [file, name] of Object.entries(wanted)) write(file, name);
            write("src/features/newModule/pages/NewPage.test.tsx", "mb-12");
            fs.mkdirSync(path.join(root, "src/ui"));
            for (const page of oldPages) write(/\.tsx?$/.test(page) ? page : `${page}/Old.tsx`, "pt-7");
            const [ofParts, ofToday] = (await Promise.all([build("src/ui/ui.css", [], path.join(root, "src")), build("src/index.css", [], path.join(root, "src"))])).map(classesOf);

            expect(Object.values(wanted).filter(name => !ofParts.has(name)), "not made for a new page").toEqual([]);
            expect(ofParts.has("mb-12"), "made for a test").toBe(false);
            for (const [name, value] of [["p-10", "--space-10"], ["gap-12", "--space-12"], ["rounded-inner", "--radius-inner"], ["bg-paid-soft", "--paid-soft"]])
                expect(ofParts.get(name), name).toContain(`var(${value})`);
            expect(Object.values(wanted).filter(name => ofToday.has(name)), "in today's css").toEqual([]);
            expect(ofToday.has("pt-7"), "an old page's own").toBe(true);
        } finally {
            fs.rmSync(root, {recursive: true, force: true});
        }
    });

    test("today's css has no night, no colour scheme and no font of its own @LOOK-042", () => {
        for (const sign of ["color-scheme", "prefers-color-scheme", "@font-face", "data-clinic-ui"]) expect(app, sign).not.toContain(sign);
    });

    test("every rule of the parts' css stands under their attribute @LOOK-041", () => {
        expect(outsideOfParts(parts)).toEqual([]);
        // Not blind
        expect(outsideOfParts(`:root { --ink: red } @media (prefers-color-scheme: dark) { ${PARTS}], body { margin: 0 } } @layer x { * { margin: 0 } }`)).toEqual([":root", "body", "*"]);
        expect(outsideOfParts(`${PARTS}] { .a { @media (width < 768px) { &:hover { margin: 0 } } } } .b { @media (width < 768px) { &:hover { margin: 0 } } }`)).toEqual([".b"]);
    });

    test("the parts' layers come after the app's, and their animations and fonts have names of their own @LOOK-041", () => {
        const layers = (css: string) => namesOf(css, "layer").flatMap(params => params.split(",").map(name => name.trim()));
        expect(layers(parts).filter((name, i, all) => name !== "properties" && all.indexOf(name) === i).slice(0, 4)).toEqual(["theme", "base", "components", "utilities"]);
        const unlayered: string[] = [];
        postcss.parse(parts).walkRules(rule => {
            // The system's own colours win over every class, as they do in the browser
            if (inside(rule).some(({name, params}) => name === "media" && params.replace(/\s/g, "") === "(forced-colors:active)")) return;
            const around = inside(rule).map(({name}) => name);
            // The system's own colours win over every class, and stand under the attribute like the rest
            if (inside(rule).some(({name, params}) => name === "media" && params === "(forced-colors: active)")) return;
            if (!around.includes("layer") && !around.includes("keyframes") && rule.nodes.some(node => node.type === "decl" && !node.prop.startsWith("--") && node.prop !== "color-scheme")) unlayered.push(rule.selector);
        });
        expect(unlayered).toEqual([]);

        const keyframes = namesOf(parts, "keyframes");
        expect(keyframes.filter(name => !name.startsWith("ui-"))).toEqual([]);
        expect(namesOf(parts, "property").filter(name => !name.startsWith("--tw-"))).toEqual([]);
        // The fonts of today's pages: index.html
        const today = fs.readFileSync("index.html", "utf8");
        expect(familiesOf(parts).sort()).toEqual(["Readex Pro", "Rubik"]);
        for (const family of familiesOf(parts)) expect(today).not.toContain(family.replace(" ", "+"));
    });

    test("nothing the app is built from reaches the gallery or a test scene @LOOK-043", () => {
        const files = fs.readdirSync("src", {recursive: true, encoding: "utf8"}).filter(file => /\.(tsx?|css)$/.test(file) && !/\.test\./.test(file));
        expect(files.filter(file => /(?:from|import)\s*\(?\s*["'][^"']*(?:e2e|harness)\//.test(fs.readFileSync(path.join("src", file), "utf8")))).toEqual([]);
        expect(fs.readFileSync("index.html", "utf8")).not.toMatch(/harness|gallery/i);
    });
});

describe("the files of the values @area:ux", () => {
    const THEME = "src/ui/theme";
    const run = (theme: string) => spawnSync(process.execPath, [path.join(theme, "build.mjs"), "--check"], {encoding: "utf8"});

    test("the css files are what the script writes, and a change by hand is refused by the file's name @LOOK-010", () => {
        expect(run(THEME).status, run(THEME).stderr).toBe(0);
        const copy = fs.mkdtempSync(path.join(os.tmpdir(), "clinichub-theme-"));
        try {
            fs.cpSync(THEME, copy, {recursive: true});
            for (const file of ["fixed.css", "names.css", "looks/nasim.css", "looks/nabd.css"]) {
                const css = fs.readFileSync(path.join(copy, file), "utf8");
                fs.writeFileSync(path.join(copy, file), css.replace(/;/, " ;"));
                const {status, stderr} = run(copy);
                expect(status, file).toBe(1);
                expect(stderr.trim().split("\n"), file).toHaveLength(1);
                expect(stderr).toContain(file);
                fs.writeFileSync(path.join(copy, file), css);
            }
            // A json changed without writing the css again
            const look = path.join(copy, "looks/nabd.json");
            fs.writeFileSync(look, fs.readFileSync(look, "utf8").replace(/"colour":\s*"#\w{6}"/, `"colour": "#07495D"`));
            expect(run(copy).stderr).toContain("looks/nabd.css");
        } finally {
            fs.rmSync(copy, {recursive: true, force: true});
        }
    });

    test("both looks set the same names, and none that is fixed for every look @LOOK-011", () => {
        const names = (file: string) => {
            const found = new Set<string>();
            postcss.parse(fs.readFileSync(path.join(THEME, file), "utf8")).walkDecls(/^--/, ({prop}) => void found.add(prop));
            return [...found].sort();
        };
        const nasim = names("looks/nasim.css");
        expect(names("looks/nabd.css")).toEqual(nasim);
        expect(nasim.filter(name => names("fixed.css").includes(name))).toEqual([]);
        expect(nasim.filter(name => /^--(?:space|text|weight|time|width|layer|shadow|danger|paid|owed|caller|call)\b/.test(name))).toEqual([]);
        expect(nasim).toContain("--main");
    });

    test("a look of another shape is refused @LOOK-009", async () => {
        // The validator ESLint brings: draft 2020-12's own name is the only thing it doesn't know
        const ajvPath = "ajv";
        const {default: Ajv} = await import(/* @vite-ignore */ ajvPath) as { default: new () => { compile: (schema: object) => (value: unknown) => boolean } };
        const schema = JSON.parse(fs.readFileSync(`${THEME}/theme.schema.json`, "utf8")) as Record<string, unknown>;
        delete schema.$schema;
        const valid = new Ajv().compile(schema);
        const look = (id: string) => JSON.parse(fs.readFileSync(`${THEME}/looks/${id}.json`, "utf8")) as Record<string, unknown>;
        const nasim = look("nasim");
        const logo = {url: "/logo.png", width: 400, height: 200, isLight: false};
        for (const good of [nasim, look("nabd"), {...nasim, logo}, {...nasim, colour: "#ffffff"}]) expect(valid(good), JSON.stringify(good)).toBe(true);
        for (const field of ["version", "id", "name", "colour", "topBar", "corners", "font"])
            expect(valid(Object.fromEntries(Object.entries(nasim).filter(([name]) => name !== field))), `without ${field}`).toBe(false);
        for (const wrong of [
            {version: 2}, {id: "Nasim"}, {name: {ar: "نسيم"}}, {name: {ar: "", en: "Nasim"}}, {colour: "#fff"}, {colour: "07495D"}, {colour: "red"}, {colour: "#07495G"},
            {topBar: "blue"}, {corners: "round"}, {font: "arial"}, {logo: {...logo, width: 100}}, {logo: {url: "/logo.png"}}, {main: "#07495D"},
        ]) expect(valid({...nasim, ...wrong}), JSON.stringify(wrong)).toBe(false);
    });

    test("the check of the looks names a wrong choice, a look nobody brings, one that is gone, a missing font and a colour that is none @LOOK-046", async () => {
        const root = fs.mkdtempSync(path.join(os.tmpdir(), "clinichub-check-"));
        const theme = path.join(root, "ui/theme");
        const change = (file: string, from: string | RegExp, to: string) => {
            const text = fs.readFileSync(path.join(theme, file), "utf8");
            expect(text, file).toMatch(from);
            fs.writeFileSync(path.join(theme, file), text.replace(from, to));
        };
        try {
            fs.cpSync(THEME, theme, {recursive: true});
            fs.copyFileSync("src/ui/ui.css", path.join(root, "ui/ui.css"));
            fs.writeFileSync(path.join(root, "package.json"), `{"type": "module"}`);
            fs.copyFileSync(path.join(theme, "looks/nasim.json"), path.join(theme, "looks/other.json"));
            change("looks/other.json", /"id":\s*"nasim"/, `"id": "other"`);
            change("looks/nabd.json", /"font":\s*"[\w-]+"/, `"font": "arial"`);
            change("../ui.css", `@import "./theme/looks/nabd.css";`, `@import "./theme/looks/nabd.css";\n@import "./theme/looks/gone.css";`);
            fs.rmSync(path.join(theme, "fonts/rubik-arabic-wght-normal.woff2"));
            change("fixed.json", /"on-danger":\s*"#ffffff"/, `"on-danger": "#fff"`);
            const {code, said} = await new Promise<{ code: unknown; said: string }>(done => {
                execFile(process.execPath, [path.join(theme, "check.mjs")], {encoding: "utf8"}, (error, stdout) => done({code: error?.code ?? 0, said: stdout}));
            });
            expect(code).toBe(1);
            const failed = said.split("\n").filter(line => line.startsWith("FAIL"));
            for (const fault of [/other\.json/, /nabd\.json.*arial/, /gone\.json/, /rubik-arabic-wght-normal\.woff2/, /on-danger/])
                expect(failed.some(line => fault.test(line)), `${fault}: ${failed.join("; ")}`).toBe(true);
        } finally {
            fs.rmSync(root, {recursive: true, force: true});
        }
    });

    test("each font has its licence beside it @LOOK-014", () => {
        const files = fs.readdirSync(`${THEME}/fonts`);
        const fonts = new Set(files.filter(file => file.endsWith(".woff2")).map(file => file.replace(/-(?:arabic|latin)-.*$/, "")));
        expect([...fonts].sort()).toEqual(["readex-pro", "rubik"]);
        for (const font of fonts) expect(fs.readFileSync(`${THEME}/fonts/OFL-${font}.txt`, "utf8")).toContain("SIL OPEN FONT LICENSE");
    });

    test("the whole check of the parts' css files passes @LOOK-030", () => {
        expect(() => execFileSync(process.execPath, ["tools/ui-checks/values.mjs"], {stdio: "pipe"})).not.toThrow();
    });
});
