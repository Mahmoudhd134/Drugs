import type {DerivedTheme} from "./derive.ts";

/** The css that puts values in force: written to files by build.mjs, and at run time for a colour no file has. */
export const NIGHT = "prefers-color-scheme: dark";
export const block = (selector: string, values: Record<string, string>) =>
    `${selector} {\n${Object.entries(values).map(([name, value]) => `  --${name}: ${value};\n`).join("")}}\n`;
export const media = (query: string, css: string) => `@media (${query}) {\n${css}}\n`;

/** A look by day, and at night when the device says so. */
export const lookCss = (selector: string, {both, light, dark}: DerivedTheme) =>
    block(selector, {...both, ...light}) + media(NIGHT, block(selector, dark));
