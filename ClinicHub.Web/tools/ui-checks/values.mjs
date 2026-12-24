/**
 * node tools/ui-checks/values.mjs [file or folder ...]   (default: src)
 * Finds values written by hand, sides instead of start and end, and names that don't exist, in css files. It reads no page:
 * the classes and styles in the code are the lint's (eslint/uiValues.js). Left out: the theme's own files, which hold the
 * values, and the older pages (eslint/oldPages.js).
 */
import {readdirSync, readFileSync, statSync} from "node:fs";
import {join} from "node:path";
import oldPages from "../../eslint/oldPages.js";
import {faultsOf, ownNames} from "./rules.mjs";

const isOld = path => oldPages.some(page => path.replace(/\\/g, "/").includes(page));
const filesOf = path => statSync(path).isDirectory()
    ? readdirSync(path).filter(name => name !== "node_modules").flatMap(name => filesOf(join(path, name)))
    : path.endsWith(".css") && !/src[\\/]ui[\\/]theme[\\/]/.test(path) && !isOld(path) ? [path] : [];

const roots = process.argv.length > 2 ? process.argv.slice(2) : ["src"];
const files = roots.flatMap(filesOf);
let count = 0;
for (const file of files) {
    const css = readFileSync(file, "utf8");
    for (const {what, text, at} of faultsOf(css, ownNames(css))) {
        count++;
        console.error(`${file}:${css.slice(0, at).split("\n").length} ${what}: ${text}`);
    }
}
if (files.length === 0) throw new Error(`no css file in ${roots.join(", ")}`);
console.log(count ? `${count} to fix` : `${files.length} css file(s) read, nothing written by hand in them. The code's classes and styles: npx eslint src`);
process.exitCode = count ? 1 : 0;
