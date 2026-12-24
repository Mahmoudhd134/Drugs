import {describe, expect, test} from "vitest";
import expected from "./derive.expected.json";
import nabd from "./looks/nabd.json";
import nasim from "./looks/nasim.json";
import {
    APART, type ApartName, contrast, derive, distance, GREY_BELOW, lch, measure, type Mode, PAIRS, room, type ThemeChoices,
} from "./derive.ts";
import {fixed, inOrder, MODES, unreadable, wcagContrast} from "./testSupport.ts";

// derive.expected.json: the values agreed with the design, for a few colours of every kind; every colour: derive.all.test.ts

const themeOf = (colour: string, choices: Partial<ThemeChoices> = {}) =>
    derive({colour, topBar: "light", corners: "medium", font: "readex-pro", ...choices}, fixed);

describe("the values worked out of a clinic's choices @area:ux", () => {
    test.each(expected.full.map(({choices, theme}) => [`${choices.colour}, ${choices.topBar} bar`, choices, theme] as const))(
        "%s: every value, day and night @LOOK-001", (_what, choices, theme) => {
            const actual = derive(choices as ThemeChoices, fixed);
            expect(inOrder(actual)).toEqual(theme);
            expect(unreadable(actual)).toEqual([]);
        });

    test.each([["nasim", nasim, "#07495d"], ["nabd", nabd, "#8d1c4c"]] as const)(
        "the look %s: every value @LOOK-002", (_id, look, colour) => {
            const known = expected.full.find(({choices}) => choices.colour === colour)!;
            expect(look).toMatchObject({...known.choices, colour: look.colour});
            expect(look.colour.toLowerCase()).toBe(colour);
            expect(inOrder(derive(look as ThemeChoices, fixed))).toEqual(known.theme);
        });

    test.each([
        ["#07495D", "as-given", null, "الأزرار بهذا اللون نهارًا، وبدرجة أفتح منه ليلًا.", "Buttons use this colour by day and a lighter shade of it at night."],
        ["#00E3FF", "adjusted", null, "الأزرار بدرجة معدّلة من هذا اللون لتظهر ويُقرأ الكلام عليها.", "Buttons use an adjusted shade of this colour so they stand out and their text can be read."],
        ["#C8102E", "close", "danger", "هذا اللون قريب من لون «الحساسية والخطر»، فأخذت الأزرار درجة منه أبعد حتى لا يختلطا.", "This colour is close to “Allergy and danger”, so buttons use a shade of it further away and the two aren't confused."],
        ["#808080", "neutral", null, "هذا اللون بلا درجة واضحة، فالأزرار بلون محايد لتظهر جيدًا.", "This colour has no clear hue, so buttons are neutral and stand out."],
        ["#001F3F", "adjusted", null, "الأزرار بدرجة معدّلة من هذا اللون لتظهر ويُقرأ الكلام عليها.", "Buttons use an adjusted shade of this colour so they stand out and their text can be read."],
        ["#FFFFFF", "neutral", null, "هذا اللون بلا درجة واضحة، فالأزرار بلون محايد لتظهر جيدًا.", "This colour has no clear hue, so buttons are neutral and stand out."],
        ["#000000", "neutral", null, "هذا اللون بلا درجة واضحة، فالأزرار بلون محايد لتظهر جيدًا.", "This colour has no clear hue, so buttons are neutral and stand out."],
    ])("%s is told as %s @LOOK-005", (colour, kind, near, ar, en) => {
        expect(themeOf(colour).result).toEqual({kind, near, ar, en});
    });

    test("each meaning is named by its own word @LOOK-005", () => {
        // The meaning's own colour is the closest there is
        for (const [near, ar, en] of [["caller", "المتصل والحجز", "Caller and booking"], ["paid", "المدفوع", "Paid"], ["call", "نداء الدكتور", "Doctor’s call"], ["danger", "الحساسية والخطر", "Allergy and danger"]]) {
            const {result} = themeOf(({...fixed.both, ...fixed.light})[near]);
            expect(result).toMatchObject({kind: "close", near});
            expect(result.ar).toContain(`«${ar}»`);
            expect(result.en).toContain(`“${en}”`);
        }
    });

    test("a colour under the grey limit is neutral, at the limit it keeps its hue @LOOK-006", () => {
        expect(GREY_BELOW).toBe(.02);
        const greys = ["#808080", "#7f8488", "#7b8488", "#788488", "#748488", "#708488", "#6c8488"];
        const kinds = greys.map(colour => ({grey: lch(colour)[1] < .02, neutral: themeOf(colour).result.kind === "neutral"}));
        for (const {grey, neutral} of kinds) expect(neutral).toBe(grey);
        expect(new Set(kinds.map(({grey}) => grey)).size).toBe(2);
    });

    test.each(["", "red", "#abc", "07495D", "#07495D80", "#07495G"])("«%s» is no #RRGGBB: it is refused @LOOK-039", colour => {
        expect(() => themeOf(colour)).toThrow("#RRGGBB");
    });

    test("capital and small letters give the same @LOOK-007", () => {
        expect(themeOf("#C8102E")).toEqual(themeOf("#c8102e"));
    });

    test("the corners and the font are those of the choice, and change no colour @LOOK-008", () => {
        const radii = (mark: number, control: number, field: number, inner: number, surface: number, sheet: number) => ({
            "radius-mark": `${mark}px`, "radius-control": `${control}px`, "radius-field": `${field}px`,
            "radius-inner": `${inner}px`, "radius-surface": `${surface}px`, "radius-sheet": `${sheet}px`,
        });
        const medium = themeOf("#07495d");
        expect(medium.both).toEqual({font: `"Readex Pro", system-ui, sans-serif`, ...radii(8, 12, 12, 16, 22, 30)});
        const slight = themeOf("#07495d", {corners: "slight", font: "rubik"});
        expect(slight.both).toEqual({font: "Rubik, system-ui, sans-serif", ...radii(4, 6, 6, 8, 10, 14)});
        const very = themeOf("#07495d", {corners: "very"});
        expect(very.both).toEqual({font: `"Readex Pro", system-ui, sans-serif`, ...radii(10, 16, 16, 20, 28, 36)});
        for (const other of [slight, very]) expect([other.light, other.dark, other.result]).toEqual([medium.light, medium.dark, medium.result]);
    });
});

describe("what the calculation measures with @area:ux", () => {
    test.each(expected.measures)("$a and $b: contrast, distance to every eye, and the colour's parts @LOOK-003", row => {
        expect(contrast(row.a, row.b)).toBeCloseTo(row.contrast, 9);
        expect(contrast(row.b, row.a)).toBeCloseTo(wcagContrast(row.a, row.b), 9);
        expect(distance(row.a, row.b)).toBeCloseTo(row.normal, 9);
        expect(distance(row.a, row.b, "protan")).toBeCloseTo(row.protan, 9);
        expect(distance(row.a, row.b, "deutan")).toBeCloseTo(row.deutan, 9);
        // A grey has no hue: the angle of a strength of nearly nothing is what the machine's last digits make it
        const isGrey = row.lch[1] < 1e-6;
        lch(row.a).slice(0, isGrey ? 2 : 3).forEach((part, i) => expect(part).toBeCloseTo(row.lch[i], 9));
    });

    test.each(expected.rooms.map(row => [`${row.hex} as ${row.name}, ${row.mode}`, row] as const))(
        "the room left to the closest meaning: %s @LOOK-004", (_what, row) => {
            const actual = room(row.name as ApartName, row.hex, row.mode as Mode, fixed);
            expect(actual).toMatchObject({what: row.room.what, eye: row.room.eye});
            expect(actual.margin).toBeCloseTo(row.room.margin, 9);
        });

    test("the distances kept are the design's @LOOK-004", () => {
        const main = {danger: [14, 5], call: [14, 8], paid: [8, 4], caller: [8, 4]};
        const ink = {danger: [10, 0], paid: [6, 0], caller: [6, 0], owed: [6, 0]};
        expect(APART).toEqual({
            light: {
                main, "main-ink": ink, "main-soft": {danger: [4.4, 0], paid: [2.5, 0], caller: [2.5, 0], owed: [4, 0]},
                "main-soft-strong": {danger: [9, 0], paid: [4, 0], caller: [4, 0], owed: [6, 0]},
            },
            dark: {
                main, "main-ink": ink, "main-soft": {danger: [7, 0], paid: [4, 0], caller: [4, 0], owed: [5, 0]},
                "main-soft-strong": {danger: [9, 0], paid: [5, 0], caller: [5, 0], owed: [6, 0]},
            },
        });
    });

    test("measure gives every pair its least contrast and its own, with the theme's values over the fixed ones @LOOK-003", () => {
        const theme = themeOf("#c8102e");
        for (const mode of MODES) {
            const values: Record<string, string> = {...fixed.both, ...fixed[mode], ...theme[mode]};
            const measured = measure(theme, mode, fixed);
            expect(measured.map(({fg, bg, min}) => [fg, bg, min])).toEqual(PAIRS.map(pair => [...pair]));
            for (const {fg, bg, min, ratio} of measured) {
                expect([4.5, 3]).toContain(min);
                expect(ratio).toBeCloseTo(wcagContrast(values[fg], values[bg]), 9);
            }
        }
        // Text needs more than a mark, also when one name is both
        const leastOf = (fg: string, bg: string) => PAIRS.filter(pair => pair[0] === fg && pair[1] === bg).map(pair => pair[2]);
        expect(leastOf("ink", "sunk")).toEqual([4.5]);
        expect(leastOf("owed-ink", "owed-soft")).toEqual([4.5]);
        expect(leastOf("danger", "surface-quiet")).toEqual([3]);
        expect(leastOf("focus", "main-soft-strong")).toEqual([3]);
        expect(leastOf("on-bar-soft", "bar")).toEqual([4.5, 3]);
    });
});
