import {describe, expect, test} from "vitest";

const SOURCES = import.meta.glob<string>(["./**/*.{ts,tsx,css}", "!./**/*.test.{ts,tsx}", "!./test*.tsx"], {query: "?raw", import: "default", eager: true});
const EXAMPLES = import.meta.glob<string>("../../e2e/harness/ui/examples/**/*.tsx", {query: "?raw", import: "default", eager: true});

/** button/Button.tsx → ["button", "Button"], for each part: what its folder's types.ts has the props of */
const PARTS = Object.keys(SOURCES)
    .map(path => /^\.\/(\w+)\/([A-Z]\w*)\.tsx$/.exec(path)?.slice(1) as [folder: string, name: string] | undefined)
    .filter(part => part !== undefined)
    .filter(([folder, name]) => new RegExp(`\\btype ${name}Props\\b`).test(SOURCES[`./${folder}/types.ts`] ?? ""));

const importsOf = (source: string) =>
    [...source.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|@import\s+(?:url\()?)["']([^"']+)["']/g)].map(([, from]) => from);
/** Where an import leads, from src: "features/auth/useAuth.ts"; a package keeps its name. */
const leadsTo = (path: string, from: string) =>
    from.startsWith(".") ? new URL(from, `file:///src/ui/${path.slice(2)}`).pathname.replace("/src/", "") : from;

const REFUSED = /^(?:features|api|app|components)\/|^(?:@mui|@emotion|@tanstack)\/|^axios\b/;

describe("the parts as a whole @area:ux", () => {
    test("there are parts to look at @PART-012", () => {
        expect(PARTS).toContainEqual(["button", "Button"]);
        expect(PARTS).toContainEqual(["frame", "PageTop"]);
    });

    test.each(PARTS)("%s/%s has its examples in the gallery @PART-012", (folder, name) => {
        // examples/field.tsx, and the folder of the same name it may be made of
        const examples = Object.keys(EXAMPLES).filter(path => path.includes(`/examples/${folder}.tsx`) || path.includes(`/examples/${folder}/`)).map(path => EXAMPLES[path]).join("\n");
        // Drawn itself, or by a part that takes its props: the Frame's `bell`
        const takenAs = [...SOURCES[`./${folder}/types.ts`].matchAll(new RegExp(`(\\w+)\\??: ${name}Props\\b`, "g"))].map(([, prop]) => `\\b${prop}[=:]`);
        expect(examples).toMatch(new RegExp([`<${name}\\b`, ...takenAs].join("|")));
    });

    test("no part imports a module, the API client or MUI @PART-013", () => {
        const imports = Object.entries(SOURCES).flatMap(([path, source]) => importsOf(source).map(from => [path, leadsTo(path, from)]));
        expect(imports).toContainEqual(["./root/UiRoot.tsx", "hooks/useLanguage.ts"]);
        expect(imports.filter(([, to]) => REFUSED.test(to))).toEqual([]);
    });

    test.each([
        [`import {useAuth} from "../../features/auth/useAuth.ts";`, true],
        [`import type {Me} from "../../features/auth/types.ts";`, true],
        [`export {http} from "../../api/client.ts";`, true],
        [`const page = import("../../features/drugs/pages/DrugsPage.tsx");`, true],
        [`import {Button} from "@mui/material";`, true],
        [`import axios from "axios";`, true],
        [`import {cx} from "../cx.ts";`, false],
    ])("%s: refused %s @PART-013", (source, refused) => {
        expect(importsOf(source).map(from => REFUSED.test(leadsTo("./button/Button.tsx", from)))).toEqual([refused]);
    });
});
