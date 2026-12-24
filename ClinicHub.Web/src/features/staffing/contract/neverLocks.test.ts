import {describe, expect, test} from "vitest";
import {neverLocks, unlockedScreens, type UnlockedScreen} from "./neverLocks.ts";

/** What a careless module says, past the types. */
const says = (screen: object) => neverLocks(screen as UnlockedScreen);

describe("screens that aren't locked @area:access", () => {
    test("one that says no full name is on it is on the list, by its name @STF-013", () => {
        neverLocks({name: "example hall screen", showsFullNames: false});
        neverLocks({name: "example queue board", showsFullNames: false});
        expect(unlockedScreens()).toEqual(expect.arrayContaining(["example hall screen", "example queue board"]));
    });

    test.each([
        ["without a name", {showsFullNames: false}],
        ["with an empty name", {name: "", showsFullNames: false}],
        ["with a blank name", {name: "  ", showsFullNames: false}],
        ["that doesn't say whether full names are on it", {name: "example silent screen"}],
        ["that shows full names", {name: "example file screen", showsFullNames: true}],
    ])("one %s is refused and isn't on the list @STF-013", (_what, screen) => {
        const before = [...unlockedScreens()];
        expect(() => says(screen)).toThrow();
        expect(unlockedScreens()).toEqual(before);
    });
});
