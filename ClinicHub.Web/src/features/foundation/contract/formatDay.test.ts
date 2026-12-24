import {afterEach, describe, expect, test, vi} from "vitest";
import i18n from "../../../i18n/index.ts";
import {CAIRO_NIGHTS} from "../../../test/cairoNights.ts";
import type {Day} from "../../../ui/field/types.ts";
import {formatDay, formatMoment, formatTime} from "./formatDay.ts";

// How a day and a time are written: docs/features/foundation/tech.md.

const MARKS = /[\u200e\u200f\u061c\u2066-\u2069]/g;
const read = (text: string) => text.replace(MARKS, "").replace(/\s+/g, " ").trim();
const day = (day: string, today: string, lang: "ar" | "en") => read(formatDay(day as Day, today as Day, lang));
const time = (moment: string, lang: "ar" | "en") => read(formatTime(moment, lang));
const moment = (at: string, of: string, lang: "ar" | "en") => read(formatMoment(at, of as Day, lang));

const {winter, forward, back} = CAIRO_NIGHTS;

/** Devices far from Cairo, and the hour each shows at 10:40 PM UTC on Saturday 2 January 2027: Node reads `TZ` anew when it changes. */
const DEVICES = [["Los Angeles", "America/Los_Angeles", 14], ["UTC", "UTC", 22], ["Cairo", "Africa/Cairo", 0], ["Kiritimati", "Pacific/Kiritimati", 12]] as const;
const putDeviceIn = (zone: string, hour: number) => {
    vi.stubEnv("TZ", zone);
    expect(new Date(winter.twelveForty).getHours(), `the device is in ${zone}`).toBe(hour);
};

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
});

describe.each(DEVICES)("on a device in %s @area:access", (_place, zone, hour) => {
    test.each([
        ["winter, 6 PM", winter.sixPm, "6:00 م", "6:00 PM"],
        ["winter, midnight", winter.midnight, "12:00 ص", "12:00 AM"],
        ["winter, after midnight", winter.twelveForty, "12:40 ص", "12:40 AM"],
        ["before the clock goes forward", forward.before, "11:30 م", "11:30 PM"],
        ["after the clock went forward", forward.after, "1:20 ص", "1:20 AM"],
        ["before the clock goes back", back.before, "11:40 م", "11:40 PM"],
        ["after the clock went back", back.after, "11:20 م", "11:20 PM"],
        ["past midnight of that night", back.pastMidnight, "12:30 ص", "12:30 AM"],
        ["summer", "2027-07-15T15:05:00Z", "6:05 م", "6:05 PM"],
    ])("%s is Cairo's time @DAY-012", (_when, at, ar, en) => {
        putDeviceIn(zone, hour);
        expect([time(at, "ar"), time(at, "en")]).toEqual([ar, en]);
    });

    test.each([
        ["2027-01-02", "السبت 2 يناير", "Saturday 2 January"],
        ["2027-07-15", "الخميس 15 يوليو", "Thursday 15 July"],
        ["2027-04-30", "الجمعة 30 أبريل", "Friday 30 April"],
        ["2027-10-29", "الجمعة 29 أكتوبر", "Friday 29 October"],
    ])("the date %s stays that day, never the one before or after @DAY-012", (date, ar, en) => {
        putDeviceIn(zone, hour);
        expect([day(date, "2027-01-02", "ar"), day(date, "2027-01-02", "en")]).toEqual([ar, en]);
    });

    test("a time after midnight stands with the day the server gave, not the date of either clock @DAY-012 @DAY-016", () => {
        putDeviceIn(zone, hour);
        expect(moment(winter.twelveForty, "2027-01-02", "ar")).toBe("يوم السبت، 12:40 ص");
        expect(moment(winter.twelveForty, "2027-01-02", "en")).toBe("Saturday, 12:40 AM");
    });

    test("60 days ahead are counted in days, whatever the clock does there meanwhile @DAY-015", () => {
        putDeviceIn(zone, hour);
        expect(day("2028-01-04", "2027-11-05", "ar")).toBe("الثلاثاء 4 يناير");
        expect(day("2028-01-05", "2027-11-05", "ar")).toBe("الأربعاء 5 يناير 2028");
    });
});

describe("a day @area:access", () => {
    test("the device's clock a year behind changes nothing: today is the clinic's @DAY-012", () => {
        vi.useFakeTimers({toFake: ["Date"], now: new Date("2026-01-01T12:00:00Z")});
        expect(day("2027-01-02", "2027-01-02", "ar")).toBe("السبت 2 يناير");
        expect(time(winter.twelveForty, "ar")).toBe("12:40 ص");
    });

    test.each([
        ["2027-01-02", "السبت 2 يناير", "Saturday 2 January"],
        ["2027-01-03", "الأحد 3 يناير", "Sunday 3 January"],
        ["2027-01-04", "الاثنين 4 يناير", "Monday 4 January"],
        ["2027-01-05", "الثلاثاء 5 يناير", "Tuesday 5 January"],
        ["2027-01-06", "الأربعاء 6 يناير", "Wednesday 6 January"],
        ["2027-01-07", "الخميس 7 يناير", "Thursday 7 January"],
        ["2027-01-08", "الجمعة 8 يناير", "Friday 8 January"],
        ["2027-02-15", "الاثنين 15 فبراير", "Monday 15 February"],
        ["2027-03-15", "الاثنين 15 مارس", "Monday 15 March"],
        ["2027-04-15", "الخميس 15 أبريل", "Thursday 15 April"],
        ["2027-05-15", "السبت 15 مايو", "Saturday 15 May"],
        ["2027-06-15", "الثلاثاء 15 يونيو", "Tuesday 15 June"],
        ["2027-07-15", "الخميس 15 يوليو", "Thursday 15 July"],
        ["2027-08-15", "الأحد 15 أغسطس", "Sunday 15 August"],
        ["2027-09-15", "الأربعاء 15 سبتمبر", "Wednesday 15 September"],
        ["2027-10-15", "الجمعة 15 أكتوبر", "Friday 15 October"],
        ["2027-11-15", "الاثنين 15 نوفمبر", "Monday 15 November"],
        ["2027-12-15", "الأربعاء 15 ديسمبر", "Wednesday 15 December"],
    ])("%s: «%s», \"%s\" @DAY-013", (date, ar, en) => {
        expect([day(date, "2027-01-02", "ar"), day(date, "2027-01-02", "en")]).toEqual([ar, en]);
    });

    test("without a language it is written in the page's @DAY-013", async () => {
        await i18n.changeLanguage("ar");
        expect(read(formatDay("2027-01-02" as Day, "2027-01-02" as Day))).toBe("السبت 2 يناير");
        await i18n.changeLanguage("en");
        expect(read(formatDay("2027-01-02" as Day, "2027-01-02" as Day))).toBe("Saturday 2 January");
    });

    test("26 December 2026 read in January 2027 has its year; Friday 1 January 2027 read on 22 December 2026 doesn't @DAY-014", () => {
        expect(day("2026-12-26", "2027-01-10", "ar")).toBe("السبت 26 ديسمبر 2026");
        expect(day("2026-12-26", "2027-01-10", "en")).toBe("Saturday 26 December 2026");
        expect(day("2027-01-01", "2026-12-22", "ar")).toBe("الجمعة 1 يناير");
        expect(day("2027-01-01", "2026-12-22", "en")).toBe("Friday 1 January");
    });

    test.each([
        ["another year, 60 days ahead", "2027-02-20", "2026-12-22", "السبت 20 فبراير", "Saturday 20 February"],
        ["another year, 61 days ahead", "2027-02-21", "2026-12-22", "الأحد 21 فبراير 2027", "Sunday 21 February 2027"],
        ["another year, one day ago", "2026-12-31", "2027-01-01", "الخميس 31 ديسمبر 2026", "Thursday 31 December 2026"],
        ["this year, 364 days ahead", "2027-12-31", "2027-01-01", "الجمعة 31 ديسمبر", "Friday 31 December"],
        ["this year, 364 days ago", "2027-01-01", "2027-12-31", "الجمعة 1 يناير", "Friday 1 January"],
    ])("%s: «%s» read on %s @DAY-015", (_what, date, today, ar, en) => {
        expect([day(date, today, "ar"), day(date, today, "en")]).toEqual([ar, en]);
    });
});

describe("a time @area:access", () => {
    test.each([
        [winter.twelveForty, "12:40 ص", "12:40 AM"],
        ["2027-01-02T10:00:00Z", "12:00 م", "12:00 PM"],
        [winter.midnight, "12:00 ص", "12:00 AM"],
        ["2027-07-15T09:00:00Z", "12:00 م", "12:00 PM"],
        ["2027-07-15T21:00:00Z", "12:00 ص", "12:00 AM"],
        ["2027-01-02T07:05:00Z", "9:05 ص", "9:05 AM"],
    ])("%s: «%s», \"%s\" @DAY-016", (at, ar, en) => {
        expect([time(at, "ar"), time(at, "en")]).toEqual([ar, en]);
    });

    test("without a language it is written in the page's @DAY-016", async () => {
        await i18n.changeLanguage("ar");
        expect(read(formatMoment(winter.twelveForty, "2027-01-02" as Day))).toBe("يوم السبت، 12:40 ص");
        await i18n.changeLanguage("en");
        expect(read(formatTime(winter.twelveForty))).toBe("12:40 AM");
    });
});
