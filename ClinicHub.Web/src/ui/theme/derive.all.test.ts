import {describe, expect, test} from "vitest";
import expected from "./derive.all.expected.json";
import {APART, type ApartName, derive, room} from "./derive.ts";
import {fixed, hashOf, MODES, unreadable} from "./testSupport.ts";

// Every stored colour: a grid through all of them, greys, and quiet colours round the grey limit. Kept apart from
// derive.test.ts, since mutation testing would run it once for every mutant.
const COLOURS = Object.entries(expected);
const PARTS = 20;

describe("the calculation on more than 1,000 colours @area:ux", () => {
    test("the list is whole @LOOK-001", () => {
        expect(COLOURS.length).toBeGreaterThan(1000);
    });

    test.each(Array.from({length: PARTS}, (_, part) => part))(
        "part %i: the agreed values, readable pairs and distance to the meanings, with both bars, day and night @LOOK-001 @LOOK-003 @LOOK-004", part => {
            const wrong: string[] = [];
            for (const [colour, hashes] of COLOURS.filter((_, i) => i % PARTS === part))
                (["light", "dark"] as const).forEach((topBar, i) => {
                    const theme = derive({colour, topBar, corners: "medium", font: "readex-pro"}, fixed);
                    if (hashOf(theme) !== hashes[i]) wrong.push(`${colour}, ${topBar} bar: other values than agreed`);
                    wrong.push(...unreadable(theme).map(pair => `${colour}, ${topBar} bar, ${pair}`));
                    for (const mode of MODES)
                        for (const name of Object.keys(APART[mode]) as ApartName[])
                            if (room(name, theme[mode][name], mode, fixed).margin < 0) wrong.push(`${colour}, ${mode}: ${name} too close to a meaning`);
                });
            expect(wrong).toEqual([]);
        });
});
