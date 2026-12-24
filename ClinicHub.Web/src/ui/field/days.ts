import type {Day} from "./types.ts";

/** The day a text stands for, as `2026-12-24`, or `null`: another form, or a day that doesn't exist (31 November). */
export const dayOf = (text: string): Day | null => {
    if (typeof text !== "string" || !/^\d{4}-\d\d-\d\d$/.test(text)) return null;
    const date = new Date(`${text}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text ? text as Day : null;
};

// A day is read and written in UTC, whatever the device's zone, so it never slips to the one before
const asDate = (day: Day) => new Date(`${day}T00:00:00Z`);

export const dayAfter = (day: Day): Day => {
    const date = asDate(day);
    date.setUTCDate(date.getUTCDate() + 1);
    return date.toISOString().slice(0, 10) as Day;
};

/** The first or the last day of its week, which starts on Saturday in both languages. */
export const weekEdge = (day: Day, edge: "first" | "last"): Day => {
    const date = asDate(day);
    const after = (date.getUTCDay() + 1) % 7;
    date.setUTCDate(date.getUTCDate() + (edge === "first" ? -after : 6 - after));
    return date.toISOString().slice(0, 10) as Day;
};

/** Days are written alike, so their order is the order of their texts. */
export const isWithin = (day: Day, min?: Day, max?: Day) => (!min || day >= min) && (!max || day <= max);

/** «الخميس 24 ديسمبر 2026»: a day of the month, for a screen reader. */
export const dayInFull = (day: Day, language: string) =>
    new Intl.DateTimeFormat(language === "ar" ? "ar-EG-u-nu-latn-ca-gregory" : "en-GB", {weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC"}).format(asDate(day));

/** «الخميس 24 ديسمبر», with the year when it isn't this one, or this one isn't known. */
export const dayInWords = (day: Day, today: Day | null, language: string) => {
    const parts = new Intl.DateTimeFormat(language === "ar" ? "ar-EG-u-nu-latn-ca-gregory" : "en-GB",
        {weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC"}).formatToParts(asDate(day));
    const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === type)?.value;
    return [part("weekday"), part("day"), part("month"), day.slice(0, 4) !== today?.slice(0, 4) && part("year")].filter(Boolean).join(" ");
};
