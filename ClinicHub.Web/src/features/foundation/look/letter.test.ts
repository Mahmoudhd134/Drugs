import {describe, expect, test} from "vitest";
import {clinicLetter} from "./letter.ts";

// What stands in place of a logo: docs/features/foundation/tech.md "The look", «The letter».

describe("a clinic's letter @area:ux", () => {
    test.each([
        ["عيادة النور", "ن"],
        ["مركز الشفاء", "ش"],
        ["مجمع السلام", "س"],
        ["د. أحمد", "أ"],
        ["عيادة", "ع"],
        ["Al Nour Clinic", "N"],
        ["Dr. Ahmed", "A"],
        ["The Smile Center", "S"],
        ["El Salam Complex", "S"],
    ])("%s: %s @LOOK-075", (name, letter) => expect(clinicLetter(name)).toBe(letter));

    test.each([
        ["  عيادة النور  ", "ن"],
        ["عيادة د. أحمد", "أ"],
        ["د.أحمد", "أ"],
        ["smile clinic", "S"],
        ["123 Clinic", "1"],
        ["🦷 Smile", "🦷"],
        ["👩‍⚕️ عيادة", "👩‍⚕️"],
    ])("%s: one whole character, %s @LOOK-076", (name, letter) => expect(clinicLetter(name)).toBe(letter));
});
