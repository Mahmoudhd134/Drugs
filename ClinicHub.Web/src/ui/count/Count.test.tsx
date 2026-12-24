import {screen} from "@testing-library/react";
import {describe, expect, test} from "vitest";
import {plain, show} from "../../test/testUi.tsx";
import {Count} from "./Count.tsx";

describe("Count @area:ux", () => {
    test.each([["ar", "3 مرضى"], ["ar", "11 مريضًا"], ["en", "1,200 patients"]] as const)("%s: «%s» is one text @PART-078", async (lang, text) => {
        await show(<p data-testid="line"><Count>{text}</Count></p>, {lang});
        const line = screen.getByTestId("line");
        expect(plain(line.textContent)).toBe(text);
        expect(line.querySelector("[aria-hidden], [aria-label], [role]")).toBeNull();
    });
});
