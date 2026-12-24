import {describe, expect, test} from "vitest";
import {numberDraft, numberOf, onlyDigits, phoneDigits, phoneInGroups} from "./digits.ts";

/** What a field of numbers gives for a typed text. */
const valueOf = (text: string, decimals = 0, belowZero = false) => numberOf(numberDraft(text, decimals, belowZero), decimals);

describe("Digits as they are typed @area:ux", () => {
    test.each([
        ["٣٥٠", 0, 350],
        ["۳۵۰", 0, 350],
        ["350", 0, 350],
        [" 3 5 0 ", 0, 350],
        ["1,250", 0, 1250],
        ["1,250,000", 0, 1_250_000],
        ["", 0, null],
        [" ", 0, null],
        // Past the decimals it is refused, never joined to the number
        ["12.5", 0, 12],
        ["12.5", 1, 12.5],
        ["12.375", 2, 12.37],
        ["١٢٫٥", 1, 12.5],
    ] as const)("«%s» in a number field with %i decimals is %s @PART-047 @PART-283", (typed, decimals, value) => {
        expect(valueOf(typed, decimals)).toBe(value);
    });

    test("a minus counts only where numbers below zero are allowed @PART-283", () => {
        expect(valueOf("-5", 0, true)).toBe(-5);
        expect(valueOf("\u22125", 0, true)).toBe(-5);
        expect(valueOf("-5", 0, false)).toBe(5);
    });

    test.each([
        ["٠١٠٠ ٠٠٠ ٠١٨٤", "01000000184"],
        ["0100-000-0184", "01000000184"],
        ["+20 100 000 0184", "+201000000184"],
        ["0100 000 0184+", "01000000184"],
        ["", ""],
    ])("«%s» in a phone field is «%s» @PART-048", (typed, kept) => {
        expect(phoneDigits(typed)).toBe(kept);
    });

    test("a PIN takes its digits only @PART-038", () => {
        expect(onlyDigits("١٢ 3+4")).toBe("1234");
    });

    test("a mobile number is read in its groups, any other as it is kept @PART-009", () => {
        expect(phoneInGroups("01000000184")).toBe("0100 000 0184");
        for (const other of ["+201000000184", "0100000018", "010000001845", "19012"]) expect(phoneInGroups(other)).toBe(other);
    });
});
