import {describe, expect, test} from "vitest";
import {cutAtNumbers, cutInRuns, directionOf} from "./direction.ts";

/** The pieces that are read on their own, with their direction. */
const apart = (text: string, page: "rtl" | "ltr") => cutInRuns(text, page).filter(run => run.dir !== undefined).map(run => [run.text, run.dir]);

describe("A text with both directions @area:ux", () => {
    test("one language gives its own direction, both or none the page's, a number is read from the left @PART-009", () => {
        for (const page of ["rtl", "ltr"] as const) {
            expect(directionOf("علي حسن", page)).toBe("rtl");
            expect(directionOf("Ali Hassan", page)).toBe("ltr");
            expect(directionOf("دواء Panadol", page)).toBe(page);
            expect(directionOf("+100", page)).toBe("ltr");
            expect(directionOf("0100 000 0184", page)).toBe("ltr");
            expect(directionOf("…", page)).toBe(page);
        }
    });

    test("in an Arabic sentence the Latin name, the signed number and the phone number stand apart @PART-009", () => {
        expect(apart("دواء Panadol 500 جديد", "rtl")).toEqual([["Panadol 500", "ltr"]]);
        expect(apart("الفرق +100 اليوم", "rtl")).toEqual([["+100", "ltr"]]);
        expect(apart("اتصل على 0100 000 0184 اليوم", "rtl")).toEqual([["0100 000 0184", "ltr"]]);
        expect(apart("دواء أ 500", "rtl")).toEqual([]);
    });

    test("in an English sentence the Arabic name stands apart @PART-009", () => {
        expect(apart("Call علي حسن today", "ltr")).toEqual([["علي حسن", "rtl"]]);
        expect(apart("Medicine 500", "ltr")).toEqual([]);
    });

    test("nothing of a text is lost or doubled where it is cut @PART-009", () => {
        for (const text of ["دواء Panadol 500 جديد", "اتصل على 0100 000 0184 اليوم", "0100 000 0184", "علي", ""])
            for (const runs of [cutInRuns(text, "rtl"), cutInRuns(text, "ltr"), cutAtNumbers(text)])
                expect(runs.map(run => run.text).join("")).toBe(text);
    });

    test("a phone number is kept whole, and nothing else @PART-211", () => {
        const whole = (runs: ReturnType<typeof cutAtNumbers>) => runs.filter(run => run.isWhole).map(run => run.text);
        for (const text of ["اتصل على 0100 000 0184 قبل 6", "Call 0100 000 0184 before 6"]) {
            expect(whole(cutAtNumbers(text))).toEqual(["0100 000 0184"]);
            expect(whole(cutInRuns(text, text.startsWith("Call") ? "ltr" : "rtl"))).toEqual(["0100 000 0184"]);
        }
        expect(whole(cutInRuns("دواء Panadol 500", "rtl"))).toEqual([]);
    });
});
