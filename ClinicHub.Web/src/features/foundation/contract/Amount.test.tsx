import {describe, expect, test} from "vitest";
import {screen} from "@testing-library/react";
import {plain, show} from "../../../test/testUi.tsx";
import {Amount} from "./Amount.tsx";

// An amount on a screen: docs/features/foundation/tech.md.

/** The text for the eyes: without what is only there for a screen reader. */
const seen = (element: Element) => {
    const copy = element.cloneNode(true) as Element;
    for (const one of copy.querySelectorAll("[hidden], .unseen, .sr-only")) one.remove();
    return plain(copy.textContent);
};
/** The text for a screen reader: a picture with a name is read by it, and what is hidden from it isn't read. */
const heard = (element: Element) => {
    const copy = element.cloneNode(true) as Element;
    for (const one of copy.querySelectorAll("[hidden], [aria-hidden=true]")) one.remove();
    for (const one of copy.querySelectorAll("[role=img][aria-label]")) one.replaceChildren(one.getAttribute("aria-label")!);
    return plain(copy.textContent);
};

describe("an amount on a screen @area:access", () => {
    test.each([
        ["ar", 300, "300 ج", "300 جنيه"],
        ["ar", 1250, "1,250 ج", "1,250 جنيه"],
        ["ar", 12.5, "12.50 ج", "12.50 جنيه"],
        ["en", 1250, "EGP 1,250", "1,250 pounds"],
    ] as const)("%s, %d: seen as «%s», heard as «%s» @CLIN-033", async (lang, amount, toSee, toHear) => {
        await show(<p data-testid="price"><Amount>{amount}</Amount></p>, {lang});
        const price = screen.getByTestId("price");
        expect(seen(price)).toBe(toSee);
        expect(heard(price)).toBe(toHear);
    });
});
