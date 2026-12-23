import type {Day} from "./types.ts";

// A day is read and written in UTC, whatever the device's zone, so it never slips to the one before
const asDate = (day: Day) => new Date(`${day}T00:00:00Z`);

export const dayAfter = (day: Day): Day => {
    const date = asDate(day);
    date.setUTCDate(date.getUTCDate() + 1);
    return date.toISOString().slice(0, 10);
};

/** The first or the last day of its week; `firstDay` is 0 for Sunday, 6 for Saturday. */
export const weekEdge = (day: Day, edge: "first" | "last", firstDay: 0 | 6): Day => {
    const date = asDate(day);
    const after = (date.getUTCDay() - firstDay + 7) % 7;
    date.setUTCDate(date.getUTCDate() + (edge === "first" ? -after : 6 - after));
    return date.toISOString().slice(0, 10);
};

/** Days are written alike, so their order is the order of their texts. */
export const isWithin = (day: Day, min?: Day, max?: Day) => (!min || day >= min) && (!max || day <= max);

/** «الخميس 24 ديسمبر», with the year only when it isn't this one. */
export const dayInWords = (day: Day, today: Day, language: string) => {
    const parts = new Intl.DateTimeFormat(language === "ar" ? "ar-EG-u-nu-latn-ca-gregory" : "en-GB",
        {weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC"}).formatToParts(asDate(day));
    const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === type)?.value;
    return [part("weekday"), part("day"), part("month"), day.slice(0, 4) !== today.slice(0, 4) && part("year")].filter(Boolean).join(" ");
};
