import {act, screen, waitFor, within} from "@testing-library/react";
import {describe, expect, test, vi} from "vitest";
import {Held} from "../testHeld.tsx";
import {aDay, plain, show, tabInto} from "../../test/testUi.tsx";
import {DateField} from "./DateField.tsx";
import type {Day} from "./types.ts";

const LABEL = "موعد الزيارة";
type Options = { near?: string[]; min?: string; max?: string; today?: string; lang?: "ar" | "en" };
const showField = async (start: string | null, {lang, today = "2026-12-22", near, min, max}: Options = {}) => {
    const days = {today: aDay(today), near: near?.map(aDay), min: min === undefined ? min : aDay(min), max: max === undefined ? max : aDay(max)};
    const onChange = vi.fn();
    const shown = await show(<>
        <Held<Day | null> start={start === null ? null : aDay(start)}>{(value, set) => (
            <DateField label={LABEL} value={value} onChange={next => {
                onChange(next);
                set(next);
            }} {...days}/>
        )}</Held>
        <p>بعد الموعد</p>
    </>, {lang});
    return {...shown, onChange};
};

const choices = async () => within(await screen.findByRole("radiogroup", {name: LABEL})).getAllByRole("radio");
const namesOf = (elements: HTMLElement[]) => elements.map(element => plain(element.getAttribute("aria-label") ?? element.closest("label")?.textContent ?? element.textContent));
const month = () => screen.findByRole("grid");
/** The day under the focus, by what is read of it. */
const focusedDay = () => plain(document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent);
/** «24 ديسمبر» is in «الخميس، 24 ديسمبر 2026»: every word, in whatever order the language puts them. */
const saysDay = (text: string, day: string) => {
    const words = text.split(/[^\p{L}\p{N}]+/u);
    return day.split(" ").every(word => words.includes(word));
};
const dayIn = (grid: HTMLElement, day: string) =>
    [...within(grid).queryAllByRole("button"), ...within(grid).queryAllByRole("gridcell")]
        .find(cell => saysDay(plain(cell.getAttribute("aria-label")), day))!;

const PIECES = {ar: [/يوم/, /شهر/, /سنة|عام/], en: [/day/i, /month/i, /year/i]};
const typeDay = async (user: Awaited<ReturnType<typeof show>>["user"], parts: string[], lang: "ar" | "en" = "ar") => {
    for (const [i, part] of parts.entries()) {
        await user.click(await screen.findByRole("spinbutton", {name: PIECES[lang][i]}));
        await user.keyboard(part);
    }
};

describe("DateField: the near days @area:ux", () => {
    test("Arabic: today, tomorrow, the weekday with its date, and another day @PART-062", async () => {
        const {user, onChange} = await showField(null, {near: ["2026-12-22", "2026-12-23", "2026-12-24"]});
        expect(namesOf(await choices())).toEqual(["اليوم", "غدًا", "الخميس 24 ديسمبر", "يوم آخر"]);
        expect(screen.queryByRole("grid")).not.toBeInTheDocument();
        expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
        await user.click(screen.getByText("غدًا"));
        expect(onChange.mock.calls).toEqual([["2026-12-23"]]);
        await user.click(screen.getByText("يوم آخر"));
        expect(await month()).toBeInTheDocument();
        expect(screen.getAllByRole("spinbutton")).toHaveLength(3);
        expect(onChange.mock.calls).toEqual([["2026-12-23"], [null]]);
    });

    test("English @PART-062", async () => {
        await showField(null, {lang: "en", near: ["2026-12-22", "2026-12-23", "2026-12-24"]});
        const [today, tomorrow, thursday, another] = namesOf(await choices());
        expect([today, tomorrow, another]).toEqual(["Today", "Tomorrow", "Another day"]);
        expect(saysDay(thursday, "Thursday 24 December"), thursday).toBe(true);
    });

    test.each([
        ["a month's end", "2026-11-30", ["2026-11-30", "2026-12-01", "2026-12-02"], "الأربعاء 2 ديسمبر"],
        ["a year's end", "2026-12-31", ["2026-12-31", "2027-01-01", "2027-01-02"], "السبت 2 يناير"],
        ["a leap day", "2028-02-28", ["2028-02-28", "2028-02-29", "2028-03-01"], "الأربعاء 1 مارس"],
    ])("over %s today and tomorrow are the page's, whatever the device's clock says @PART-065", async (_what, today, near, third) => {
        vi.useFakeTimers({toFake: ["Date"], now: new Date(`${near[2]}T09:00:00Z`)});
        await showField(null, {today, near});
        const names = namesOf(await choices());
        // The year may be said when it isn't today's
        expect(names).toEqual(["اليوم", "غدًا", expect.stringMatching(new RegExp(`^${third}(?: \\d{4})?$`)), "يوم آخر"]);
    });
});

describe("DateField: the month @area:ux", () => {
    const onDay24 = async (options: Options = {}) => {
        const shown = await showField("2026-12-24", options);
        const grid = await month();
        const start = dayIn(grid, options.lang === "en" ? "December 24" : "24 ديسمبر");
        act(() => start.focus());
        return {...shown, grid};
    };

    test("each day is read with its full date @PART-063", async () => {
        await onDay24();
        expect(saysDay(focusedDay(), "الخميس 24 ديسمبر 2026"), focusedDay()).toBe(true);
    });

    test("Tab reaches the chosen day @PART-063", async () => {
        const {user} = await showField("2026-12-24");
        const grid = await month();
        await tabInto(user, grid);
        expect(saysDay(focusedDay(), "24 ديسمبر"), focusedDay()).toBe(true);
    });

    test.each([
        ["ar", "{ArrowLeft}", "25 ديسمبر"], ["ar", "{ArrowRight}", "23 ديسمبر"], ["ar", "{ArrowDown}", "31 ديسمبر"], ["ar", "{ArrowUp}", "17 ديسمبر"],
        ["ar", "{PageUp}", "24 نوفمبر"], ["ar", "{PageDown}", "24 يناير 2027"], ["ar", "{Home}", "السبت 19 ديسمبر"], ["ar", "{End}", "الجمعة 25 ديسمبر"],
        ["en", "{ArrowRight}", "December 25"], ["en", "{ArrowLeft}", "December 23"], ["en", "{ArrowDown}", "December 31"],
        ["en", "{Home}", "Sunday December 20"], ["en", "{End}", "Saturday December 26"],
    ] as const)("%s: %s goes to %s @PART-063", async (lang, key, day) => {
        const {user, onChange} = await onDay24({lang});
        await user.keyboard(key);
        await waitFor(() => expect(saysDay(focusedDay(), day), `${focusedDay()}: ${day}`).toBe(true));
        expect(onChange).not.toHaveBeenCalled();
    });

    test("Enter takes the day @PART-063", async () => {
        const {user, onChange} = await onDay24();
        await user.keyboard("{ArrowLeft}{Enter}");
        await waitFor(() => expect(onChange.mock.calls).toEqual([["2026-12-25"]]));
    });

    test("only days from the least to the most can be chosen @PART-066", async () => {
        const {user, grid, onChange} = await onDay24({min: "2026-12-22", max: "2026-12-30"});
        for (const day of ["21 ديسمبر", "31 ديسمبر"]) {
            expect(dayIn(grid, day).closest(`[aria-disabled="true"], [disabled]`)).not.toBeNull();
            await user.click(dayIn(grid, day));
        }
        expect(onChange).not.toHaveBeenCalled();
        for (const day of ["22 ديسمبر", "30 ديسمبر"]) await user.click(dayIn(grid, day));
        expect(onChange.mock.calls).toEqual([["2026-12-22"], ["2026-12-30"]]);
    });
});

describe("DateField: typed @area:ux", () => {
    test.each([
        ["ar", ["24", "12", "2026"]], ["ar", ["٢٤", "١٢", "٢٠٢٦"]], ["en", ["24", "12", "2026"]],
    ] as const)("%s: %j is 24 December 2026 @PART-064", async (lang, parts) => {
        const {user, onChange} = await showField(null, {lang});
        await typeDay(user, [...parts], lang);
        await user.click(screen.getByText("بعد الموعد"));
        expect(screen.getAllByRole("spinbutton")).toHaveLength(3);
        expect(onChange).toHaveBeenLastCalledWith("2026-12-24");
    });

    test.each([
        ["31", "11", "2025"], ["31", "2", "2026"], ["31", "4", "2026"], ["29", "2", "2027"],
    ])("%s/%s/%s doesn't exist: it stays as typed, is wrong, and never becomes another day @PART-195", async (...parts) => {
        const {user, onChange} = await showField(null);
        await typeDay(user, parts);
        await user.click(screen.getByText("بعد الموعد"));
        for (const [i, part] of parts.entries()) expect(await screen.findByRole("spinbutton", {name: PIECES.ar[i]})).toHaveTextContent(part);
        expect(document.querySelector("[aria-invalid=true]"), "the field is wrong").not.toBeNull();
        expect(screen.getByText("لا يوجد يوم بهذا التاريخ. راجع اليوم والشهر.")).toBeVisible();
        expect(onChange.mock.calls.filter(([value]) => value !== null)).toEqual([]);
    });

    test.each([["21", "12", "2026"], ["31", "12", "2026"]])("%s/%s/%s is outside the least and the most: no day, and the field says which there are @PART-066", async (...parts) => {
        const {user, onChange} = await showField("2026-12-24", {min: "2026-12-22", max: "2026-12-30"});
        await typeDay(user, parts);
        await user.click(screen.getByText("بعد الموعد"));
        expect(onChange).toHaveBeenLastCalledWith(null);
        expect(await screen.findByText(/^اختر يومًا من .*22 ديسمبر.* إلى .*30 ديسمبر/)).toBeVisible();
    });

    test("a day half typed is no day yet @PART-064", async () => {
        const {user, onChange} = await showField(null);
        await typeDay(user, ["24", "12"]);
        expect(onChange.mock.calls.filter(([value]) => value !== null)).toEqual([]);
    });

    test("29 February of a leap year does @PART-064", async () => {
        const {user, onChange} = await showField(null);
        await typeDay(user, ["29", "2", "2028"]);
        await user.click(screen.getByText("بعد الموعد"));
        expect(onChange).toHaveBeenLastCalledWith("2028-02-29");
    });
});

describe("DateField: what is no day @area:ux", () => {
    test.each(["", "2026-12-24T10:00:00Z", "2026-02-30", "غدًا"])("«%s» got past the types: the field is empty, the browser is told, and the page isn't @PART-185", async text => {
        const reported = vi.fn();
        vi.stubGlobal("reportError", reported);
        const onChange = vi.fn();
        await show(<DateField label={LABEL} today={aDay("2026-12-22")} value={text as Day} onChange={onChange}/>);
        await month();
        const empty = screen.getAllByRole("spinbutton").map(piece => piece.getAttribute("aria-valuenow"));
        expect(empty).toEqual([null, null, null]);
        expect(reported).toHaveBeenCalled();
        expect(onChange).not.toHaveBeenCalled();
    });
});
