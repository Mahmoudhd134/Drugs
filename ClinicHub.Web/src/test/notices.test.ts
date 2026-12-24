import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {afterEach, beforeEach, describe, expect, test, vi} from "vitest";
import {notices} from "../../tools/notices/notices.ts";

// docs/tech/overview.md, tools/notices: the licences of what goes into a build, on small folders of the test's own

let root = "";
beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "clinichub-notices-"));
});
afterEach(() => fs.rmSync(root, {recursive: true, force: true}));

const put = (file: string, text: string) => {
    const full = path.join(root, file);
    fs.mkdirSync(path.dirname(full), {recursive: true});
    fs.writeFileSync(full, text);
    return full;
};
const putPackage = (name: string, licence?: string) => {
    put(`node_modules/${name}/package.json`, JSON.stringify({name, version: "1.2.3"}));
    if (licence) put(`node_modules/${name}/LICENSE`, licence);
    return put(`node_modules/${name}/dist/index.js`, "");
};

/** The file the build gets; an error stops it. */
const write = (modules: string[], {watched = [], assets = []}: { watched?: string[]; assets?: string[] } = {}) => {
    const plugin = notices() as unknown as {
        configResolved: (config: { root: string; publicDir: string }) => void;
        generateBundle: (this: unknown, options: unknown, bundle: unknown) => void;
    };
    const emitFile = vi.fn<(file: { fileName: string; source: string }) => void>();
    plugin.configResolved({root, publicDir: path.join(root, "public")});
    plugin.generateBundle.call({
        getModuleIds: () => modules,
        getWatchFiles: () => watched,
        emitFile,
        error: (message: string) => { throw new Error(message); },
    }, {}, Object.fromEntries(assets.map(name => [name, {type: "asset", originalFileNames: [name]}])));
    expect(emitFile).toHaveBeenCalledTimes(1);
    return emitFile.mock.calls[0][0];
};

describe("The licences of what is built in @area:ux", () => {
    test("each package a file came from is in the file once, with its version and text, scoped and css ones too @UX-048", () => {
        const plain = putPackage("plain", "Licence of plain");
        const scoped = putPackage("@scope/inner", "Licence of inner");
        const sheet = putPackage("sheet", "Licence of sheet");
        putPackage("unused", "Licence of unused");
        const {fileName, source} = write([plain, `${plain}?commonjs-module`, scoped, put("src/main.ts", "")], {watched: [sheet]});
        expect(fileName).toBe("THIRD-PARTY-NOTICES.txt");
        for (const name of ["plain", "@scope/inner", "sheet"]) expect(source.split(`\n${name} 1.2.3\n`), name).toHaveLength(2);
        for (const text of ["Licence of plain", "Licence of inner", "Licence of sheet"]) expect(source.split(text), text).toHaveLength(2);
        expect(source).not.toContain("unused");
    });

    test("fonts of ours, built in or copied, bring the text beside them @UX-048", () => {
        put("src/fonts/one.woff2", "");
        put("src/fonts/OFL.txt", "Licence of one");
        put("public/fonts/print/two.woff2", "");
        put("public/fonts/print/LICENSE.txt", "Licence of two");
        const {source} = write([], {assets: ["src/fonts/one.woff2"]});
        for (const text of ["Fonts: one.woff2", "Licence of one", "Fonts: two.woff2", "Licence of two"]) expect(source).toContain(text);
    });

    test("what has no text stops the build, and all of it is named @UX-049", () => {
        put("public/fonts/bare.woff2", "");
        const modules = [putPackage("fine", "Licence of fine"), putPackage("bare"), putPackage("@scope/bare")];
        expect(() => write(modules)).toThrow(/@scope\/bare 1\.2\.3; Fonts: bare\.woff2; bare 1\.2\.3/);
    });
});
