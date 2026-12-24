import {describe, expect, test} from "vitest";
import {formatAmount} from "./formatAmount.ts";

// docs/features/foundation/tech.md "Mechanisms and their temporary answers" (`formatAmount`).

const MARKS = /[\u200e\u200f\u061c\u2066-\u2069]/g;

describe("an amount of money @area:access", () => {
    test.each([
        [300, "300 ج", "EGP 300"],
        [0, "0 ج", "EGP 0"],
        [1250.5, "1,250.50 ج", "EGP 1,250.50"],
        [1250, "1,250 ج", "EGP 1,250"],
        [0.05, "0.05 ج", "EGP 0.05"],
    ])("%d: «%s», \"%s\"; piastres only when there are any @ANS-031", (amount, ar, en) => {
        expect(formatAmount(amount, "ar").replace(MARKS, "")).toBe(ar);
        expect(formatAmount(amount, "en").replace(MARKS, "")).toBe(en);
    });
});
