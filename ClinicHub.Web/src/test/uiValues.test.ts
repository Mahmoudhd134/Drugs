import {spawnSync} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {afterEach, describe, expect, test, vi} from "vitest";
import {ESLint, Linter} from "eslint";
import tseslint from "typescript-eslint";

// The rule on values written by hand (docs/design/ui-parts.md § For all parts; what is allowed: clinic-ui K1), over small
// samples and over the parts themselves. Each wrong sample stands beside the right way to write it.

type Rule = Linter.Config & { ignores: string[] };
const rulePath = "../../eslint/uiValues.js";
const cssRulesPath = "../../tools/ui-checks/rules.mjs";
const commentsPath = "../../eslint/lintComments.js";
const loadRule = async () => (await import(/* @vite-ignore */ rulePath) as { default: Rule }).default;
const loadCssRules = async () => await import(/* @vite-ignore */ cssRulesPath) as
    { faultsOf: (css: string, own?: Set<string>) => { what: string; text: string; at: number }[]; ownNames: (css: string) => Set<string> };
const loadComments = async () => await import(/* @vite-ignore */ commentsPath) as { refusedComments: (code: string, rules: string[]) => unknown[] };

const PART = "src/ui/sample/Sample.tsx";
const NEW_PAGE = "src/features/newModule/pages/NewPage.tsx";
/** The lines the rule refuses, as `line: message`. */
const lint = async (code: string, file = PART) => {
    const linter = new Linter({cwd: process.cwd()});
    const jsx = {files: ["**/*.{ts,tsx}"], languageOptions: {parser: tseslint.parser as Linter.Parser, parserOptions: {ecmaFeatures: {jsx: true}}}};
    const messages = linter.verify(code, [jsx, await loadRule()], {filename: file});
    for (const message of messages) expect(message.ruleId, message.message).toBe("ui/values");
    return messages.map(({line, message}) => `${line}: ${message}`);
};
const withClass = (name: string) => `export const A = () =>\n    <div className="${name}"/>;`;
const withStyle = (style: string) => `export const A = () =>\n    <div style={{${style}}}/>;`;
const inCss = async (css: string) => (await loadCssRules()).faultsOf(css).map(({what, text}) => `${what}: ${text}`);

/** The same value in a class, in a style and in css. */
type Row = { classes?: string[]; styles?: string[]; css?: string[] };
/** Each sample with what the rule says of it. */
const read = async ({classes = [], styles = [], css = []}: Row) => {
    const said: [sample: string, faults: string[]][] = [];
    for (const name of classes) said.push([name, await lint(withClass(name))]);
    for (const style of styles) said.push([style, await lint(withStyle(style))]);
    for (const line of css) said.push([line, await inCss(`.a { ${line} }`)]);
    return said;
};
const expectRefused = async (row: Row) => {
    const said = await read(row);
    expect(said.filter(([, faults]) => faults.length === 0).map(([sample]) => sample), "passed").toEqual([]);
    // The file's own line, and the class that is wrong
    for (const [sample, faults] of said.slice(0, (row.classes ?? []).length + (row.styles ?? []).length)) {
        for (const fault of faults) expect(fault, sample).toMatch(/^2: /);
        if (row.classes?.includes(sample)) expect(faults.join(), sample).toContain(sample);
    }
};
const expectAllowed = async (row: Row) => {
    expect((await read(row)).filter(([, faults]) => faults.length > 0), "refused").toEqual([]);
};

describe("a value written by hand in the parts and new pages @area:ux", () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.resetModules();
    });

    test("a colour @LOOK-020", async () => {
        await expectRefused({
            classes: ["bg-[#07495d]", "text-[rgb(0,0,0)]", "border-[oklch(0.5_0.1_200)]"],
            styles: [`color: "#07495d"`, `background: "rgb(7 73 93)"`, `color: "oklch(0.5 0.1 200)"`, `color: "white"`, `color: "RED"`, `borderColor: "red"`, `border: "var(--edge-width) solid red"`, `boxShadow: "0 0 var(--space-1) black"`],
            css: ["color: #fff;", "background: rgba(0, 0, 0, .5);", "color: oklch(0.5 0.1 200);", "border-color: red;"],
        });
        await expectAllowed({classes: ["bg-main", "text-on-main", "border-main-edge"], styles: [`color: "var(--ink)"`, `color: "currentColor"`, `background: "transparent"`], css: ["color: var(--ink);", "background: none;"]});
    });

    test("a size @LOOK-021", async () => {
        await expectRefused({
            classes: ["p-[13px]", "w-[2rem]"],
            styles: [`width: 12`, `width: "12px"`, `padding: "0.5rem"`],
            css: ["width: 12px;", "padding: 0.5rem;", "margin: 1em;"],
        });
        await expectAllowed({classes: ["p-4", "h-control", "rounded-inner"], styles: [`width: "var(--width-panel)"`], css: ["width: var(--width-panel);"]});
    });

    test("a time, a font and a weight @LOOK-021", async () => {
        await expectRefused({
            classes: ["duration-[150ms]", "font-[Arial]", "font-[700]"],
            styles: [`transition: "opacity 150ms"`, `fontFamily: "Arial"`, `fontWeight: 700`, `fontWeight: "700"`, `fontWeight: "bold"`],
            css: ["transition: opacity 150ms;", "animation-duration: .2s;", "font-family: Arial;", "font-weight: 700;", "font-weight: bold;"],
        });
        await expectAllowed({
            classes: ["duration-small", "font-strong"], styles: [`transition: "opacity var(--time-small)"`, `fontWeight: "var(--weight-strong)"`],
            css: ["transition: opacity var(--time-small);", "font-family: var(--font);", "font-weight: var(--weight-strong);"],
        });
    });

    test("a left or a right side @LOOK-022", async () => {
        await expectRefused({
            classes: ["ml-2", "mr-2", "pl-2", "pr-2", "left-0", "right-0", "text-left", "text-right", "border-l", "border-r", "rounded-l-inner", "rounded-tr-inner", "float-left"],
            styles: [`marginLeft: 0`, `paddingRight: 0`, `left: 0`, `borderLeft: 0`, `textAlign: "right"`, `float: "left"`],
            css: ["margin-left: 0;", "padding-right: 0;", "left: 0;", "text-align: right;", "float: left;", "border-left: 0;", "border-top-left-radius: 0;"],
        });
        await expectAllowed({
            classes: ["ms-2", "pe-2", "start-0", "end-0", "text-start", "text-end", "rounded-s-inner"], styles: [`marginInlineStart: 0`, `textAlign: "end"`],
            css: ["margin-inline-start: 0;", "inset-inline-end: 0;", "text-align: start;"],
        });
    });

    test("a name that doesn't exist @LOOK-023", async () => {
        await expectRefused({classes: ["bg-primary", "p-7", "bg-[var(--primary)]"], styles: [`color: "var(--primary)"`], css: ["color: var(--primary);"]});
        // A name the same file sets is known there
        const {faultsOf, ownNames} = await loadCssRules();
        const css = ".a { --own: var(--ink); color: var(--own); }";
        expect(faultsOf(css, ownNames(css))).toEqual([]);
    });

    test("nothing of the scales Tailwind and shadcn come with @LOOK-024", async () => {
        await expectRefused({
            classes: ["bg-red-500", "text-white", "bg-black", "rounded-lg", "shadow-md", "text-sm", "text-xl", "font-sans", "font-bold", "max-w-md", "bg-background", "text-muted-foreground", "duration-150", "animate-spin"],
        });
    });

    test("what needs no name @LOOK-025", async () => {
        await expectAllowed({
            classes: ["w-full", "p-0", "flex-1", "grid-cols-[1fr_2fr]", "max-w-[40ch]"],
            styles: [`margin: 0`, `opacity: 1`, `width: "50%"`, `gridTemplateColumns: "1fr 2fr"`, `maxWidth: "40ch"`, `flexGrow: 1`],
            css: ["margin: 0;", "width: calc(100% - 0px);", "opacity: 1;", "flex: 1;", "width: 50%;", "grid-template-columns: 1fr 2fr;", "max-width: 40ch;"],
        });
        expect(await inCss("@media (max-width: 767px) { .a { margin: 0; } }")).toEqual([]);
    });

    test("a gradient and a blur @LOOK-026", async () => {
        await expectRefused({
            classes: ["bg-[linear-gradient(var(--ink),var(--main))]"], styles: [`background: "radial-gradient(var(--ink), var(--main))"`],
            css: ["background: linear-gradient(var(--ink), var(--main));", "backdrop-filter: blur(var(--space-2));"],
        });
    });

    test("wherever the class or the value is written @LOOK-020 @LOOK-024", async () => {
        const passed: string[] = [];
        for (const code of [
            `<div className={open ? "bg-red-500" : "bg-main"}/>`, `<div className={open && "bg-red-500"}/>`, `<div className={cx("p-4", open && "bg-red-500")}/>`,
            "<div className={`p-4 bg-red-500`}/>", `<Other panelClassName="bg-red-500"/>`, `<svg fill="#07495d"/>`, `<path stroke="white"/>`, `<svg width={24}/>`, `<svg width="24px"/>`,
        ]) if ((await lint(`export const A = ({open}: {open: boolean}) =>\n    ${code};`)).length !== 1) passed.push(code);
        expect(passed).toEqual([]);
        expect(await lint(`const classes = cx("bg-red-500");`)).toHaveLength(1);
        expect(await lint(`const colour = "#07495d";`, "src/ui/sample/look.ts")).toHaveLength(1);
        expect(await lint(`export const A = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 4h16"/></svg>;`)).toEqual([]);
        // A class put together from pieces can't be checked
        expect(await lint("export const A = ({tone}: {tone: string}) => <div className={`bg-${tone}`}/>;")).toHaveLength(1);
        expect(await lint(`export const A = ({tone}: {tone: string}) => <div className={"bg-" + tone}/>;`)).toHaveLength(1);
    });

    test("a library with a look of its own @LOOK-034", async () => {
        const others = ["@mui/material", "@mui/material/Box", "@mui/icons-material", "@emotion/styled", "@emotion/react", "styled-components", "react-icons/fa", "@fontsource/roboto"];
        for (const file of [NEW_PAGE, "src/features/newModule/look.ts", PART]) {
            for (const name of others) {
                for (const code of [`import {Box} from "${name}";`, `import "${name}";`, `export {Box} from "${name}";`, `export * from "${name}";`, `export const load = () => import("${name}");`]) {
                    const said = await lint(code, file);
                    expect(said, `${file}: ${code}`).toHaveLength(1);
                    expect(said[0]).toContain(`"${name}"`);
                }
            }
            for (const name of ["react", "react-router-dom", "react-i18next", "lucide-react", "../../../ui/button/Button.tsx"])
                expect(await lint(`import {A} from "${name}";`, file), `${file}: ${name}`).toEqual([]);
        }
        // Today's pages keep theirs, and so does what stands round them, by the written list
        for (const file of ["src/features/drugs/pages/DrugsPage.tsx", "src/app/TrialClinicLayout.tsx", "src/features/operations/components/TrialStrip.tsx"])
            expect(await lint(`import {Box} from "@mui/material";`, file), file).toEqual([]);
    });

    test("a class that isn't written where it can be checked @LOOK-035", async () => {
        const page = (before: string, attribute: string) => `${before}\nexport const A = ({state}: {state: "open" | "done"}) => <div ${attribute}/>;`;
        const passed: string[] = [];
        for (const [before, attribute] of [
            [`const MAP = {open: "p-4", done: "bg-main"};`, "className={MAP[state]}"],
            [`const MAP = {open: "p-4", done: "bg-main"} as const;`, "className={MAP.open}"],
            [`const LOOK = "p-4";`, "className={LOOK}"],
            [`const lookOf = (state: string) => state === "open" ? "p-4" : "p-2";`, "className={lookOf(state)}"],
            [`import clsx from "./clsx.ts";`, `className={clsx("p-4", state === "open" && "bg-main")}`],
            ["", `className={["p-4", state === "open" ? "bg-main" : "bg-sunk"].join(" ")}`],
            [`const MAP = {open: "p-4", done: "bg-main"};`, `className={cx("p-2", MAP.open)}`],
            [`const LIST = ["p-4", "bg-main"];`, "className={cx(...LIST)}"],
            [`const LOOK = "p-4";`, "{...{className: LOOK}}"],
            ["", `{...{className: "bg-red-500"}}`],
            [`const more = {className: "bg-red-500"};`, "{...more}"],
            [`const MAP = {open: cx("p-4"), done: "bg-main"};`, "className={MAP[state]}"],
            [`const MAP = {open: cx("p-4"), done: cx("bg-mian")};`, "className={MAP[state]}"],
            [`const LOOK = "p-4";`, "panelClassName={LOOK}"],
        ]) if ((await lint(page(before, attribute), NEW_PAGE)).length === 0) passed.push(`${before} ${attribute}`);
        expect(passed, "passed").toEqual([]);

        const refused: string[] = [];
        for (const [before, attribute] of [
            [`const LOOK = cx("p-4");`, "className={LOOK}"],
            [`const MAP = {open: cx("p-4"), done: cx("bg-main")};`, "className={MAP[state]}"],
            [`const MAP: Record<string, string> = {open: cx("p-4"), done: cx("bg-main")};`, `className={cx("m-2", MAP.open, state === "done" && "bg-sunk")}`],
            ["", `className={state === "open" ? "p-4" : undefined}`],
            ["", `{...{className: "p-4"}}`],
            ["", `panelClassName="p-4"`],
        ]) refused.push(...(await lint(page(before, attribute), NEW_PAGE)).map(fault => `${before} ${attribute}: ${fault}`));
        for (const code of [
            "export const A = ({className}: {className: string}) => <div className={className}/>;",
            `export const A = ({panelClassName}: {panelClassName: string}) => <div className={cx("p-4", panelClassName)}/>;`,
            "export const A = (props: {iconClassName: string}) => <div className={props.iconClassName}/>;",
        ]) refused.push(...(await lint(code, NEW_PAGE)).map(fault => `${code}: ${fault}`));
        expect(refused, "refused").toEqual([]);
    });

    test("a value the names have no place for: a layer, a see-through, a line height, a part of the screen, a side @LOOK-037", async () => {
        await expectRefused({classes: ["z-50", "opacity-50", "leading-[1.2]", "w-[37vw]", "translate-x-2", "origin-left"]});
        await expectAllowed({classes: ["z-panel", "opacity-0", "leading-body", "w-1/2", "translate-x-2 rtl:-translate-x-2", "origin-top"]});
        const icon = (size: string) => lint(`import {Search} from "lucide-react";\nexport const A = () => <Search ${size}/>;`, NEW_PAGE);
        for (const size of ["size={24}", `size="24"`]) expect(await icon(size), size).toHaveLength(1);
        expect(await icon(`className="size-icon"`)).toEqual([]);
        // A style kept apart from its element
        expect(await lint("const box = {width: 12};\nexport const A = () => <div style={box}/>;", NEW_PAGE)).toHaveLength(1);
        expect(await lint(`const box = {width: "50%"};\nexport const A = () => <div style={box}/>;`, NEW_PAGE)).toEqual([]);
    });

    /** What a new page says before `A`, and what `A` draws. `passed`: the samples nothing is said of; `refused`: the others, with what is said. */
    const judge = async (samples: readonly (readonly [before: string, drawn: string])[]) => {
        const passed: string[] = [];
        const refused: string[] = [];
        for (const [before, drawn] of samples) {
            const faults = await lint(`${before}\nexport const A = ({n, open, size, width}: {n: number; open: boolean; size: "small" | "big"; width: number}) => ${drawn};`, NEW_PAGE);
            const sample = `${before} ${drawn}`.trim();
            if (faults.length === 0) passed.push(sample);
            else refused.push(`${sample}: ${faults.join(" ")}`);
        }
        return {passed, refused};
    };

    test("a value is followed from the style to where it is written @LOOK-098", async () => {
        expect((await judge([
            ["const WIDTH = 240;", "<div style={{width: WIDTH}}/>"],
            [`const WIDTH = "240px";`, "<div style={{width: WIDTH}}/>"],
            ["const SMALL = 12;\nconst GAP = SMALL;", "<div style={{gap: GAP}}/>"],
            ["const WIDTH = 240;", "<div style={{width: `${WIDTH}px`}}/>"],
            [`import {MIN_ITEM_WIDTH_MM} from "../../printTemplates/constants.ts";`, "<div style={{width: MIN_ITEM_WIDTH_MM}}/>"],
            ["", "<div style={{width: 24 * n}}/>"],
            ["", "<div style={{marginTop: n + 12}}/>"],
            ["const LINE = 48;", "<div style={{height: n * LINE}}/>"],
            ["", "<div style={{width: open ? 240 : 0}}/>"],
            ["", "<div style={{width: open ? undefined : 240}}/>"],
            ["", "<div style={open ? {width: 240} : undefined}/>"],
            ["", "<div style={open ? {} : {width: 240}}/>"],
            ["", "<div style={open && {width: 240}}/>"],
            ["", "<div style={{...(open && {width: 240})}}/>"],
            ["const BOX = {width: 240};", "<div style={{...BOX, margin: 0}}/>"],
            ["const BOX = {width: 240};\nconst CARD = {...BOX};", "<div style={CARD}/>"],
            ["const SIZES = {small: 12, big: 24};", "<div style={{width: SIZES.small}}/>"],
            ["const SIZES = {small: 12, big: 24};", "<div style={{width: SIZES[size]}}/>"],
            ["const BOXES = {small: {width: 12}, big: {width: 24}};", "<div style={BOXES[size]}/>"],
            [`const COLOUR = "#123";`, "<div style={{color: COLOUR}}/>"],
            [`const COLOUR = "tomato";`, "<div style={{color: COLOUR}}/>"],
            [`const COLOURS = {small: "red", big: "blue"};`, "<div style={{background: COLOURS[size]}}/>"],
            ["", "<button onClick={({currentTarget}) => currentTarget.animate([{opacity: 0}, {opacity: 1}], 300)}/>"],
            ["const TIME = 300;", "<button onClick={({currentTarget}) => currentTarget.animate([{opacity: 0}, {opacity: 1}], {duration: TIME})}/>"],
        ])).passed, "passed").toEqual([]);
    });

    test("a name, a share of the room and what is known only at run time pass, wherever they are written @LOOK-098", async () => {
        expect((await judge([
            [`const WIDTH = "var(--width-panel)";`, "<div style={{width: WIDTH}}/>"],
            [`const COLOURS = {small: "var(--ink)", big: "currentColor"};`, "<div style={{color: COLOURS[size]}}/>"],
            [`const BOX = {width: "50%"};`, "<div style={{...BOX, margin: 0}}/>"],
            ["", "<div style={{width}}/>"],
            ["", "<div style={{width: n * width}}/>"],
            ["", "<div style={{width: `${width}px`}}/>"],
            ["", "<div style={{width: `${n * 100}%`}}/>"],
            ["", `<div style={open ? {width: "100%"} : undefined}/>`],
            ["", "<div style={{opacity: open ? 1 : 0, flexGrow: 2 * n}}/>"],
        ])).refused, "refused").toEqual([]);
    });

    const ICON = `import {Search} from "lucide-react";`;
    test("an icon's colour, line and size by hand @LOOK-099", async () => {
        expect((await judge([
            [ICON, `<Search color="red"/>`], [ICON, `<Search color="#07495d"/>`], [`${ICON}\nconst COLOUR = "tomato";`, "<Search color={COLOUR}/>"],
            [ICON, `<Search stroke="white"/>`], [ICON, `<Search fill={open ? "red" : "none"}/>`],
            [ICON, "<Search strokeWidth={3}/>"], [`${ICON}\nconst LINE = 3;`, "<Search strokeWidth={LINE}/>"],
            [ICON, "<Search width={24} height={24}/>"], [`${ICON}\nconst SIZE = 24;`, "<Search size={SIZE}/>"],
        ])).passed, "passed").toEqual([]);
        expect((await judge([
            [ICON, `<Search className="size-icon text-main-ink" aria-hidden/>`], [ICON, `<Search color="var(--ink)"/>`], [ICON, `<Search color="currentColor" fill="none"/>`],
        ])).refused, "refused").toEqual([]);
    });

    test("an icon's line written as a text @LOOK-099", async () => {
        expect((await judge([[ICON, `<Search strokeWidth="3"/>`]])).passed, "passed").toEqual([]);
    });

    test("a name made see-through, a short form with two different sides and a move to one side @LOOK-100", async () => {
        await expectRefused({
            classes: ["text-ink/70", "bg-main/50", "m-[0_var(--space-4)_0_0]"],
            styles: [
                `margin: "0 var(--space-4) 0 0"`, `padding: "0 var(--space-1) 0 var(--space-2)"`, `inset: "0 auto 0 0"`, `borderWidth: "0 0 0 var(--edge-width)"`,
                `borderRadius: "var(--radius-inner) 0 0 var(--radius-inner)"`,
                `transform: "translateX(var(--space-2))"`, `transform: "translateX(-50%)"`, `transform: "translate3d(var(--space-2), 0, 0)"`,
            ],
        });
        await expectAllowed({
            classes: ["text-ink", "bg-main", "mx-4"],
            styles: [
                `margin: "0 var(--space-4)"`, `padding: "var(--space-1) var(--space-2) var(--space-3)"`, `inset: "0 auto"`, `borderRadius: "var(--radius-inner) var(--radius-inner) 0 0"`,
                `transform: "translateY(var(--space-2))"`, `transform: "translateX(0)"`,
            ],
        });
    });

    test("a page with css of its own @LOOK-100", async () => {
        const {passed} = await judge([["", `<style>{".a { margin: 0; }"}</style>`], [`const SHEET = ".a { margin: 0; }";`, "<style>{SHEET}</style>"]]);
        expect(passed).toEqual([]);
    });

    test("a component of today's pages in a new one; their types, lists and plain functions pass @LOOK-101", async () => {
        for (const code of [
            `import {PageHeader} from "../../../components/common/PageHeader.tsx";`, `export {PageHeader} from "../../../components/common/PageHeader.tsx";`,
            `export * from "../../../components/common/EmptyState.tsx";`, `export const load = () => import("../../../components/common/PageHeader.tsx");`,
            `import {useConfirm} from "../../../components/common/useConfirm.tsx";`, `import {DrugText} from "../../drugs/components/DrugText.tsx";`,
            `import {createAppTheme} from "../../../app/theme.ts";`,
        ]) {
            const said = await lint(code, NEW_PAGE);
            expect(said, code).toHaveLength(1);
            expect(said[0], code).toContain(/"([^"]+)"/.exec(code)![1]);
        }
        for (const code of [
            `import type {Drug} from "../../drugs/types.ts";`, `import {type NavItem} from "../../../app/navigation.tsx";`, `import {NAV_ITEMS} from "../../../app/navigation.tsx";`,
            `import {PAGE_SIZES} from "../../../components/common/pageSizes.ts";`, `import {fetchDrugs} from "../../drugs/api.ts";`, `import {withRequirements} from "../../roles/permissionChoice.ts";`,
        ]) expect(await lint(code, NEW_PAGE), code).toEqual([]);
        // Between today's pages nothing changed
        expect(await lint(`import {PageHeader} from "../../../components/common/PageHeader.tsx";`, "src/features/drugs/pages/DrugsPage.tsx")).toEqual([]);
    });

    test("a number of an order, data, a picture, a drawing and a library that draws nothing pass @LOOK-038", async () => {
        for (const code of [
            `export const order = "#123";`, `export const A = () => <p title="#123">#123</p>;`, `export const pause = "30s";`, `export const sheet = {name: "A5", margin: "12px"};`,
            `export const CHOICES = ["12px", "30s"];`, `export const A = () => <img src="/logo.png" alt="" width={120} height="40"/>;`,
            "export const A = () => <canvas width={300} height={150}/>;",
            `export const A = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeWidth={2} d="M4 4h16"/><rect strokeWidth="1.5" width={8} height={8}/></svg>;`,
            `import {z} from "zod";\nexport const name = z.string();`, `import {format} from "date-fns";\nexport {addDays} from "date-fns/addDays";`,
        ]) expect(await lint(code, NEW_PAGE), code).toEqual([]);
    });

    test("what only looks like a value passes @LOOK-038", async () => {
        await expectAllowed({classes: ["rounded-t-surface", "shadow-none"], styles: ["lineClamp: 2"]});
        for (const code of [
            `import {Table} from "./Table.tsx";\nexport const A = () => <Table size={20}/>;`,
            `export const title = "Order #1234";`, `export const address = "/api/files?size=12px";`, `export const label = "المقاس 12px";`,
        ]) expect(await lint(code, NEW_PAGE), code).toEqual([]);
    });

    test("a sentence for people is no value @LOOK-025", async () => {
        expect(await lint(`export const A = () => <p>Room 12px red, left: 3</p>;`)).toEqual([]);
    });

    test("no comment switches it off @LOOK-027", async () => {
        const {refusedComments} = await loadComments();
        for (const comment of ["// @off-next-line ui/values", "/* @off ui/values */", "// @off-line ui/values -- only here", "/* @off */", `/* @set ui/values: "off" */`])
            expect(refusedComments(comment.replace("@off", "eslint-disable").replace("@set", "eslint"), ["ui/values"]), comment).toHaveLength(1);
        // The app's own lint protects the rule
        expect(fs.readFileSync("eslint.config.js", "utf8")).toMatch(/refuseSwitchingOff\('src', \[[^\]]*'ui\/values'[^\]]*]\)/);
    });

    test("a new page is under the rule without being told, a folder of today only by the list @LOOK-028", async () => {
        const code = withClass("bg-red-500");
        for (const file of ["src/features/newModule/pages/NewPage.tsx", "src/features/newModule/contract/Card.tsx", "src/components/NewThing.tsx", "src/pages/NewPage.tsx", "src/app/NewLayout.tsx"])
            expect(await lint(code, file), file).toHaveLength(1);
        for (const file of ["src/features/drugs/pages/DrugsPage.tsx", "src/ui/sample/Sample.test.tsx", "src/test/sample.tsx"]) expect(await lint(code, file), file).toEqual([]);
    });

    test("it sees the .ts files of a new page, and the css outside the parts @LOOK-036", async () => {
        for (const file of ["src/features/newModule/look.ts", "src/app/newThing.ts", "src/components/newThing.ts", "src/ui/sample/look.ts"]) {
            expect(await lint(`export const LINE = cx("bg-red-500");`, file), file).toHaveLength(1);
            expect(await lint(`export const LINE = cx("p-4");`, file), file).toEqual([]);
        }
        expect(await lint(`export const LINE = cx("bg-red-500");`, "src/features/drugs/look.ts")).toEqual([]);

        const root = fs.mkdtempSync(path.join(os.tmpdir(), "clinichub-css-"));
        const write = (file: string, css: string) => {
            fs.mkdirSync(path.dirname(path.join(root, file)), {recursive: true});
            fs.writeFileSync(path.join(root, file), css);
        };
        const check = () => {
            const {status, stderr} = spawnSync(process.execPath, [path.resolve("tools/ui-checks/values.mjs")], {cwd: root, encoding: "utf8"});
            return {status, said: stderr.replace(/\\/g, "/").trim()};
        };
        try {
            write("src/features/newModule/page.module.css", ".a {\n  color: var(--ink);\n}\n");
            write("src/features/drugs/old.css", ".a { width: 12px; }\n");
            expect(check()).toEqual({status: 0, said: ""});
            write("src/features/newModule/page.module.css", ".a {\n  margin-left: 12px;\n}\n");
            const {status, said} = check();
            expect(status).toBe(1);
            expect(said).toMatch(/^src\/features\/newModule\/page\.module\.css:2 /);
            expect(said).not.toContain("old.css");
        } finally {
            fs.rmSync(root, {recursive: true, force: true});
        }
    });

    test.each([
        ["only in the lint's list", (css: string) => css.replace(`@source "./features/roles";`, ""), "src/features/roles"],
        ["only in today's css", (css: string) => `${css}\n@source "./features/newModule";\n`, "src/features/newModule"],
    ])("an older page that is %s stops the lint by its name @LOOK-033", async (_where, change, page) => {
        const read = fs.readFileSync;
        const sheet = path.resolve("src/index.css");
        const changed = (file: fs.PathOrFileDescriptor, options?: unknown) => {
            const text = read(file, options as "utf8");
            if (path.resolve(String(file)) !== sheet) return text;
            expect(change(text)).not.toBe(text);
            return change(text);
        };
        vi.spyOn(fs, "readFileSync").mockImplementation(changed as typeof fs.readFileSync);
        vi.resetModules();
        await expect(loadRule()).rejects.toThrow(page);
    });

    test("the list of older folders never grows, and a folder that is gone leaves it @LOOK-029", async () => {
        const older = ["src/app", "src/components/common", "src/components/layout", "src/features/access", "src/features/admin", "src/features/attachments",
            "src/features/auth", "src/features/dosing", "src/features/drugs", "src/features/prescription", "src/features/printTemplates", "src/features/protocols",
            "src/features/roles", "src/features/staff"];
        // Never add one here: a new page uses the parts and their names
        const known = ["**/*.test.*", "src/test/**", "src/main.tsx", "src/ui/theme/**"];
        const isOlder = (pattern: string) => older.some(folder => `${pattern}/`.startsWith(`${folder}/`));
        expect((await loadRule()).ignores.filter(pattern => !known.includes(pattern) && !isOlder(pattern))).toEqual([]);

        const exists = fs.existsSync;
        vi.spyOn(fs, "existsSync").mockImplementation(file => !String(file).endsWith(path.join("features", "roles")) && exists(file));
        vi.resetModules();
        await expect(loadRule()).rejects.toThrow("src/features/roles");
    });

    test("a part or a new page of the foundation that acts on a pointer, a mouse or a finger that goes down or up @LOOK-102", async () => {
        const eslint = new ESLint();
        const refused = async (handler: string, filePath: string) => {
            const [{messages}] = await eslint.lintText(`export const A = ({act}: { act: () => void }) => <button type="button" ${handler}={act}/>;`, {filePath});
            return messages.some(({ruleId}) => ruleId === "no-restricted-syntax");
        };
        for (const file of ["src/ui/button/Button.tsx", "src/features/foundation/setup/SetupPage.tsx"]) {
            for (const handler of ["onPointerDown", "onPointerUp", "onMouseDown", "onMouseUp", "onTouchStart", "onTouchEnd", "onMouseDownCapture"])
                expect(await refused(handler, file), `${handler} in ${file}`).toBe(true);
            expect(await refused("onClick", file), `onClick in ${file}`).toBe(false);
        }
    }, 60_000);

    test("nothing is written by hand in the parts themselves @LOOK-030", async () => {
        const files = fs.readdirSync("src/ui", {recursive: true, encoding: "utf8"}).map(file => `src/ui/${file.split(path.sep).join("/")}`);
        const {faultsOf, ownNames} = await loadCssRules();
        const found: string[] = [];
        for (const file of files.filter(file => /\.tsx?$/.test(file) && !/\.test\.|^src\/ui\/theme\//.test(file)))
            found.push(...(await lint(fs.readFileSync(file, "utf8"), file)).map(message => `${file}:${message}`));
        for (const file of files.filter(file => file.endsWith(".css") && !file.startsWith("src/ui/theme/"))) {
            const css = fs.readFileSync(file, "utf8");
            found.push(...faultsOf(css, ownNames(css)).map(({what, text}) => `${file}: ${what}: ${text}`));
        }
        expect(found).toEqual([]);
        expect(files.length).toBeGreaterThan(40);
    });
});
