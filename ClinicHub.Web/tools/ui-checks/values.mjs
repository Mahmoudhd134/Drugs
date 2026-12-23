/**
 * node tools/ui-checks/values.mjs [file or folder ...]   (default: src/ui)
 * Finds values written by hand, sides instead of start and end, and names that don't exist, in css files; the code's classes
 * and styles are the lint's (eslint/uiValues.js). The theme's own files hold the values, so they are left out.
 */
import {readdirSync, readFileSync, statSync} from "node:fs";
import {join} from "node:path";
import {faultsOf, ownNames} from "./rules.mjs";

const filesOf = path => statSync(path).isDirectory()
    ? readdirSync(path).filter(name => name !== "node_modules").flatMap(name => filesOf(join(path, name)))
    : path.endsWith(".css") && !/src[\\/]ui[\\/]theme[\\/]/.test(path) ? [path] : [];

const roots = process.argv.length > 2 ? process.argv.slice(2) : ["src/ui"];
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
console.log(count ? `${count} to fix` : `${files.length} css file(s), nothing written by hand`);
process.exitCode = count ? 1 : 0;
