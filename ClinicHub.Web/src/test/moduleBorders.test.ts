import {beforeEach, describe, expect, test, vi} from "vitest";
import {Linter} from "eslint";
import tseslint from "typescript-eslint";

// The lint rule on uses between modules: docs/design/architecture.md § 3.7 "Module borders". Today's list is replaced by
// `list`, so the samples depend on no real use; their files exist, as the rule asks of a listed one.

const mocked = vi.hoisted(() => ({list: [] as string[]}));
vi.mock("../../eslint/moduleCrossings.js", () => ({
    get default() {
        return mocked.list;
    },
}));

const FROM = "access/usePermissions.ts";

/** What the rule says about this code in a file below src/features. */
const lint = async (code: string, {file = `src/features/${FROM}`, list = [] as string[]} = {}) => {
    mocked.list = list;
    vi.resetModules();
    const rulePath = "../../eslint/moduleBorders.js";
    const {default: borders} = await import(/* @vite-ignore */ rulePath) as { default: Linter.Config };
    const linter = new Linter({cwd: process.cwd()});
    const messages = linter.verify(code, [{files: ["**/*.{ts,tsx}"], languageOptions: {parser: tseslint.parser as Linter.Parser}}, borders], {filename: file});
    // A parse error or a file no config matches would look like a refusal, or like none
    for (const message of messages) expect(message.ruleId, message.message).toBe("modules/borders");
    return messages.map(message => message.message);
};

describe("module borders of the web app @area:infra", () => {
    beforeEach(() => {
        mocked.list = [];
    });

    test.each([
        ["an import", `import {useAuth} from "../auth/useAuth.ts";`],
        ["a type import", `import type {User} from "../auth/useAuth.ts";`],
        ["an import for its effects", `import "../auth/useAuth.ts";`],
        ["a re-export", `export {useAuth} from "../auth/useAuth.ts";`],
        ["a re-export of everything", `export * from "../auth/useAuth.ts";`],
        ["a dynamic import", `const load = () => import("../auth/useAuth.ts");`],
        ["the type of an import", `type User = import("../auth/useAuth.ts").User;`],
        ["a path from the web root", `import {useAuth} from "/src/features/auth/useAuth.ts";`],
        ["a path that goes round", `import {useAuth} from "../../features/auth/useAuth.ts";`],
    ])("%s of another module outside its contract is refused and names the file @MOD-020", async (_what, code) => {
        const messages = await lint(code);
        expect(messages).toHaveLength(1);
        expect(messages[0]).toContain("auth/useAuth.ts");
    });

    test("a glob that reaches another module, and a path known only at run time, are refused @MOD-020", async () => {
        expect(await lint(`const all = import.meta.glob("../auth/*.ts");`)).toHaveLength(1);
        expect(await lint(`const all = import.meta.glob("../**/*.ts");`)).toHaveLength(1);
        expect(await lint(`const load = (name: string) => import(name);`)).toHaveLength(1);
    });

    test("a contract, the own module, every place outside features and a package are open @MOD-021", async () => {
        for (const path of ["../auth/contract/index.ts", "../auth/contract/useName.ts", "./permissions.ts", "../../api/client.ts",
            "../../components/common/PageHeader.tsx", "../../hooks/useLatest.ts", "../../utils/clipboard.ts", "react"])
            expect(await lint(`import {x} from "${path}";`), path).toEqual([]);
    });

    test("a test file and a file outside features are not checked @MOD-021", async () => {
        const code = `import {useAuth} from "../features/auth/useAuth.ts"; import {y} from "../auth/useAuth.ts";`;
        for (const file of ["src/features/access/x.test.ts", "src/features/access/x.test.tsx", "src/app/App.tsx"])
            expect(await lint(code, {file}), file).toEqual([]);
    });

    test("a listed use is allowed from that file to that file only @MOD-022", async () => {
        const list = [`${FROM} -> auth/useAuth.ts`];
        const use = `import {useAuth} from "../auth/useAuth.ts";`;
        expect(await lint(use, {list})).toEqual([]);
        // Another file of the other module
        const other = await lint(`${use} import {session} from "../auth/session.ts";`, {list});
        expect(other).toHaveLength(1);
        expect(other[0]).toContain("auth/session.ts");
        // Another file of this module
        const mine = await lint(use, {list, file: "src/features/access/permissions.ts"});
        expect(mine).toHaveLength(1);
        expect(mine[0]).toContain("auth/useAuth.ts");
    });

    test("an entry its file no longer uses is refused and named @MOD-023", async () => {
        const entry = `${FROM} -> auth/useAuth.ts`;
        const messages = await lint("export const nothing = 1;", {list: [entry]});
        expect(messages).toHaveLength(1);
        expect(messages[0]).toContain(entry);
    });

    test("an entry of a file that is gone, one repeated and one out of order stop the lint @MOD-023", async () => {
        const entry = `${FROM} -> auth/useAuth.ts`;
        await expect(lint("", {list: ["access/gone.ts -> auth/useAuth.ts"]})).rejects.toThrow("access/gone.ts");
        await expect(lint("", {list: [entry, entry]})).rejects.toThrow(entry);
        await expect(lint("", {list: [entry, "access/components/RequirePermission.tsx -> auth/useAuth.ts"]})).rejects.toThrow("RequirePermission.tsx");
    });
});
