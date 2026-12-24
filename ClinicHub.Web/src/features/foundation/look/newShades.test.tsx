import {expect, test, vi} from "vitest";
import {clinicRoot, lookOf, saysChanged, valueIn} from "../../../test/pages/clinicLook.ts";
import {renderFoundation} from "../../../test/pages/foundation.tsx";
import type {DerivedTheme} from "../../../ui/theme/derive.ts";
import {keepLook} from "./kept.ts";
import {lookKey, seenKey} from "./storage.ts";

// The shades are worked out anew each time, never kept: docs/features/foundation/tech.md "The look".

/** A version of the application whose calculation gives another main colour. */
const NEW_MAIN = "#123456";
vi.mock("../../../ui/theme/derive.ts", async original => {
    const module = await original<typeof import("../../../ui/theme/derive.ts")>();
    const derive = (...values: Parameters<typeof module.derive>): DerivedTheme => {
        const shades = module.derive(...values);
        return {...shades, light: {...shades.light, main: NEW_MAIN}};
    };
    return {...module, derive};
});

test("a clinic saved its colour, and a new calculation gives another shade: the button has it, and nothing kept changes @LOOK-080 @area:ux", async () => {
    const look = {theme: "nasim", color: "#1565C0"};
    for (const key of [lookKey(1), seenKey(1, 1)]) keepLook(key, {theme: "nasim", colour: "#1565C0"});
    const lookKept = () => Object.fromEntries(Object.entries({...localStorage} as Record<string, string>).filter(([key]) => key.startsWith("clinichub.")));
    const kept = lookKept();
    await renderFoundation({source: {answers: [{type: "clinic", look}]}});
    expect(lookOf()).toEqual({theme: "nasim", colour: "#1565c0"});
    expect(valueIn(clinicRoot(), "main")).toBe(NEW_MAIN);
    expect(look).toEqual({theme: "nasim", color: "#1565C0"});
    expect(lookKept()).toEqual(kept);
    expect(saysChanged(), "the clinic chose nothing new").toEqual([]);
});
