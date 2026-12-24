import {describe, expect, test} from "vitest";
import {formatAmount} from "./formatAmount.ts";

// docs/features/foundation/tech.md "Mechanisms and their temporary answers" (`formatAmount`).

const MARKS = /[\u200e\u200f\u061c\u2066-\u2069]/g;
const read = (text: string) => text.replace(MARKS, "").replace(/\s+/g, " ");

describe("an amount of money @area:access", () => {
    test.each([
        [300, "300 ج", "EGP 300", "300 ج.م"],
        [12.5, "12.50 ج", "EGP 12.50", "12.50 ج.م"],
        [1250, "1,250 ج", "EGP 1,250", "1,250 ج.م"],
        [0, "0 ج", "EGP 0", "0 ج.م"],
        [1250.5, "1,250.50 ج", "EGP 1,250.50", "1,250.50 ج.م"],
        [0.05, "0.05 ج", "EGP 0.05", "0.05 ج.م"],
    ])("%d: «%s», \"%s\"; in a message and on paper «%s» in both languages; piastres only when there are any @CLIN-032", (amount, ar, en, paper) => {
        expect([formatAmount(amount, "ar"), formatAmount(amount, "en")].map(read)).toEqual([ar, en]);
        expect([formatAmount(amount, "ar", "paper"), formatAmount(amount, "en", "paper")].map(read)).toEqual([paper, paper]);
    });
});
