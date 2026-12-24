import {beforeEach, describe, expect, test, vi} from "vitest";
import {keepLook, readLook} from "./kept.ts";
import {lookKey} from "./storage.ts";

// What this device keeps of a clinic's look: docs/features/foundation/tech.md "The look", docs/tech/overview.md "Browser storage".

const KEY = lookKey(7);
const LOOK = {theme: "nabd", colour: "#C8102E"} as const;

describe("the look a device keeps @area:ux", () => {
    beforeEach(() => localStorage.clear());

    test("it comes back as it was kept, under its own clinic alone @LOOK-061", () => {
        keepLook(KEY, LOOK);
        expect(readLook(KEY)).toEqual(LOOK);
        expect(readLook(lookKey(8))).toBeNull();
        keepLook(KEY, {theme: "nasim", colour: null});
        expect(readLook(KEY)).toEqual({theme: "nasim", colour: null});
    });

    test("the theme and the colour are all that is kept, whatever else came with them @LOOK-061", () => {
        keepLook(KEY, {...LOOK, logoId: "3f0c", name: "عيادة النور", letter: "ن"} as typeof LOOK);
        const kept = Object.values({...localStorage}).join();
        expect(kept).toContain("nabd");
        for (const other of ["3f0c", "عيادة", "ن"]) expect(kept).not.toContain(other);
    });

    const good = () => {
        keepLook(KEY, LOOK);
        return JSON.parse(localStorage.getItem(KEY)!) as Record<string, unknown>;
    };
    test.each([
        ["broken", () => "{"],
        ["empty", () => ""],
        ["no object", () => "7"],
        ["of another version", () => JSON.stringify({...good(), v: 99})],
        ["of a theme nobody has", () => JSON.stringify({...good(), theme: "example"})],
        ["with a colour that is none", () => JSON.stringify({...good(), color: "red;}"})],
    ])("%s: as if there were none @LOOK-062", (_what, value) => {
        const text = value();
        localStorage.setItem(KEY, text);
        expect(readLook(KEY)).toBeNull();
    });

    test("a browser that refuses to keep anything: none, and no error @LOOK-062", () => {
        const refuse = () => {
            throw new DOMException("refused", "SecurityError");
        };
        for (const act of ["getItem", "setItem", "removeItem"] as const) vi.spyOn(Storage.prototype, act).mockImplementation(refuse);
        expect(() => keepLook(KEY, LOOK)).not.toThrow();
        expect(readLook(KEY)).toBeNull();
    });
});
