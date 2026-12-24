import {describe, expect, test} from "vitest";
import {choiceOf, isSameChoice} from "./choice.ts";

// What is drawn for a clinic's choice: docs/features/foundation/tech.md "The look", «Shades».

describe("a clinic's choice @area:ux", () => {
    test.each([undefined, null])("none (%s): ours in its own colour @LOOK-050", chosen =>
        expect(choiceOf(chosen)).toEqual({theme: "nasim", colour: null}));

    test("a theme this version doesn't know is ours, with the clinic's colour @LOOK-094", () => {
        expect(choiceOf({theme: "example", color: "#C8102E"})).toEqual({theme: "nasim", colour: "#C8102E"});
        expect(choiceOf({theme: "example"})).toEqual({theme: "nasim", colour: null});
    });

    test.each([["nasim", "#07495D"], ["nabd", "#8D1C4C"]])("%s with its own colour is the same as with none @LOOK-094", (theme, own) => {
        for (const color of [own, own.toLowerCase()]) expect(isSameChoice(choiceOf({theme, color}), choiceOf({theme}))).toBe(true);
        expect(isSameChoice(choiceOf({theme, color: "#C8102E"}), choiceOf({theme}))).toBe(false);
    });

    test("the other theme's own colour is a colour chosen @LOOK-094", () =>
        expect(choiceOf({theme: "nasim", color: "#8D1C4C"}).colour).toBe("#8D1C4C"));
});
