import {existsSync, readdirSync, readFileSync, statSync} from "node:fs";
import {basename, dirname, join, resolve} from "node:path";
import type {Plugin} from "vite";

const FILE = "THIRD-PARTY-NOTICES.txt";
const TEXTS = /^(licen[cs]e|copying|notice|ofl)/i;
const FONT = /\.(woff2?|ttf|otf)$/i;
const RULE = "=".repeat(80);

const textsIn = (folder: string) => readdirSync(folder).filter(name => TEXTS.test(name) && statSync(join(folder, name)).isFile()).sort()
    .map(name => readFileSync(join(folder, name), "utf8").replace(/\r\n/g, "\n").trim());

/** The folder of the package a file belongs to; nothing for a file of our own. */
const packageOf = (id: string) => {
    // Vite's own helper in the build has a name and no file
    if (id.startsWith("\0vite/")) return "node_modules/vite";
    const path = id.replace(/^\0/, "").replace(/\?.*$/, "").replace(/\\/g, "/");
    return /^.*\/node_modules\/(?:@[^/]+\/)?[^/]+(?=\/)/.exec(path)?.[0];
};

/**
 * Writes the licences of what goes into the build, in one file beside index.html. The build itself says what that is: each
 * package a file came from, and each folder a font came from. So a new package or font is in it with nothing to add by hand.
 * One without a licence text stops the build: put the text in `tools/notices/texts/<package>.txt` (a `/` in the name is
 * `__`), or beside the font.
 */
export const notices = (): Plugin => {
    let root = "";
    let publicDir = "";
    return {
        name: "notices",
        apply: "build",
        configResolved: config => {
            root = config.root;
            publicDir = config.publicDir;
        },
        generateBundle(_, bundle) {
            const parts = new Map<string, string[]>();
            const missing: string[] = [];
            const add = (title: string, texts: string[]) => {
                if (texts.length > 0) parts.set(title, texts);
                else missing.push(title);
            };

            // What css files import isn't among the modules, but the build watches it
            for (const folder of new Set([...this.getModuleIds(), ...this.getWatchFiles()].map(packageOf))) {
                if (!folder || !existsSync(join(folder, "package.json"))) continue;
                const {name, version} = JSON.parse(readFileSync(join(folder, "package.json"), "utf8")) as { name: string; version: string };
                const own = textsIn(folder);
                const kept = join(import.meta.dirname, "texts", `${name.replace("/", "__")}.txt`);
                add(`${name} ${version}`, own.length > 0 || !existsSync(kept) ? own : [readFileSync(kept, "utf8").trim()]);
            }

            const shipped = Object.values(bundle).flatMap(file => file.type === "asset" ? file.originalFileNames.map(name => resolve(root, name)) : []);
            const copied = existsSync(publicDir) ? readdirSync(publicDir, {recursive: true, encoding: "utf8"}).map(name => join(publicDir, name)) : [];
            const fonts = [...shipped, ...copied].filter(file => FONT.test(file) && !packageOf(file));
            for (const folder of new Set(fonts.map(file => dirname(file))))
                add(`Fonts: ${fonts.filter(file => dirname(file) === folder).map(file => basename(file)).sort().join(", ")}`, textsIn(folder));

            if (missing.length > 0) this.error(`No licence text for: ${missing.sort().join("; ")} (tools/notices/notices.ts)`);
            const source = [...parts].sort(([a], [b]) => a < b ? -1 : 1).map(([title, texts]) => [RULE, title, RULE, "", texts.join("\n\n")].join("\n")).join("\n\n\n");
            this.emitFile({type: "asset", fileName: FILE, source: `This application contains the following works of others, each under its own licence.\n\n\n${source}\n`});
        },
    };
};
