import {describe, expect, test} from "vitest";
import {chosenOfRole, type ClinicWord, definitionsOfClinic, stateOfWord, toggleWord, wordNeededBy, wordsOfClinic} from "./wordChoice.ts";

/** Example permissions: `a.write` and `a.print` need `a.read`; `b.list` and `b.edit` belong to one word. */
const definitions = [["a.read", []], ["a.write", ["a.read"]], ["a.print", ["a.read"]], ["b.list", []], ["b.edit", ["b.list"]], ["c.use", ["b.list"]]].map(([key, requires]) =>
    ({key: key as string, module: "", resource: "", action: "", requires: requires as string[]}));
const word = (name: string, ...keys: string[]): ClinicWord => ({name, group: "clinic", keys});
const [reads, writes, prints, manages, uses] = [word("reads", "a.read"), word("writes", "a.write"), word("prints", "a.print"), word("manages", "b.list", "b.edit"), word("uses", "c.use")];
const words = [reads, writes, prints, manages, uses];
const held = (...keys: string[]) => new Set(keys);

describe("The words of a role @area:access", () => {
    test("an ordinary clinic has no words; a trial one those its owner holds, and a key without a word last @ACT-016 @ACT-024", () => {
        const catalog = [definitions[0]].map(one => ({...one, key: "drugs.list"}));
        expect(wordsOfClinic(catalog, ["drugs.list"])).toBeNull();

        const own = wordsOfClinic(catalog, ["example.new", "visits.read", "patients.list"])!;
        expect(own.map(({name, group, keys}) => [name, group, keys])).toEqual([
            ["seesPatients", "patients", ["patients.list"]],
            ["readsVisit", "visit", ["visits.read"]],
            ["example.new", null, ["example.new"]],
        ]);
        expect(definitionsOfClinic(catalog, ["drugs.list", "visits.write"]).map(({key, requires}) => [key, requires])).toEqual([["drugs.list", []], ["visits.write", ["visits.read"]]]);
    });

    test("ticked when all is held, half ticked only for a key nobody else needs, otherwise empty @ACT-067", () => {
        expect(stateOfWord(definitions, held("b.list", "b.edit"), manages)).toBe("ticked");
        expect(stateOfWord(definitions, held("b.list"), manages)).toBe("part");
        expect(stateOfWord(definitions, held("b.list", "c.use"), manages)).toBe("empty");
        expect(stateOfWord(definitions, held("a.read"), manages)).toBe("empty");
    });

    test("locked by every word that needs all it has, and by none that doesn't @ACT-024 @ACT-067", () => {
        const names = (...keys: string[]) => (of: ClinicWord) => wordNeededBy(definitions, held(...keys), of, words).map(({name}) => name);
        expect(names("a.read", "a.write", "a.print", "c.use", "b.list")(reads)).toEqual(["writes", "prints"]);
        expect(names("a.read")(reads)).toEqual([]);
        expect(names("b.list", "c.use")(manages)).toEqual(["uses"]);
        expect(names("b.list", "b.edit", "c.use")(manages), "a key of it is held for itself").toEqual([]);
    });

    test("in a role that is opened a whole word and a key nobody needs count as chosen, what only came along doesn't @ACT-066 @ACT-067", () => {
        expect(chosenOfRole(definitions, held("b.list", "c.use"), words)).toEqual(["c.use"]);
        expect(chosenOfRole(definitions, held("a.read", "a.write"), words)).toEqual(["a.read", "a.write"]);
        expect(chosenOfRole(definitions, held("b.list"), words)).toEqual(["b.list"]);
    });

    test("a press gives every key of a word or takes them, and leaves the rest @ACT-024", () => {
        expect(toggleWord(definitions, held("a.read"), manages)).toEqual(["a.read", "b.list", "b.edit"]);
        expect(toggleWord(definitions, held("a.read", "b.list"), manages)).toEqual(["a.read", "b.list", "b.edit"]);
        expect(toggleWord(definitions, held("a.read", "b.list", "b.edit"), manages)).toEqual(["a.read"]);
    });
});
