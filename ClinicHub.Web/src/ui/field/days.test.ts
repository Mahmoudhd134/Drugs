import {describe, expect, test} from "vitest";
import {dayOf} from "./days.ts";

describe("a day from a text @area:ux", () => {
    test.each(["2026-12-24", "2028-02-29", "2026-01-01", "2026-12-31"])("%s is a day @PART-185", text => expect(dayOf(text)).toBe(text));

    test.each([
        "", " ", "2026-12-24T10:00:00Z", "2026-12-24 ", "2026-02-30", "2027-02-29", "2025-11-31", "2026-13-01", "2026-00-10", "2026-1-5", "24/12/2026", "٢٠٢٦-١٢-٢٤", "غدًا",
    ])("«%s» is none @PART-185", text => expect(dayOf(text)).toBeNull());
});
