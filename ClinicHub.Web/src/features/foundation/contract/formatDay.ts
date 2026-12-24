import i18n from "../../../i18n/index.ts";
import {dayInWords} from "../../../ui/field/days.ts";
import type {Day} from "../../../ui/field/types.ts";

const current = () => i18n.resolvedLanguage ?? i18n.language;

/** Every clinic is there. */
const CLINIC_ZONE = "Africa/Cairo";
/** A coming day of another year says it only from this many days away. */
const NEAR_DAYS = 60;
const DAY = 24 * 60 * 60 * 1000;

const daysUntil = (day: Day, today: Day) => (Date.parse(day) - Date.parse(today)) / DAY;

/**
 * A day as every screen writes it: «السبت 2 يناير», "Saturday 2 January". With its year only when it is another year than today's and the day has
 * passed or is more than 60 days away.
 * @param today The clinic's day (`useClinicDay`), never the device's.
 */
export const formatDay = (day: Day, today: Day, language = current()): string => {
    const away = daysUntil(day, today);
    const isNear = away >= 0 && away <= NEAR_DAYS;
    // The year is left out when it is that of the day beside it
    return dayInWords(day, isNear ? day : today, language);
};

/** A moment's time in Cairo: «12:40 ص», "12:40 AM". @param moment ISO UTC, from the server. */
export const formatTime = (moment: string, language = current()): string => {
    const parts = new Intl.DateTimeFormat("en-GB", {timeZone: CLINIC_ZONE, hourCycle: "h23", hour: "2-digit", minute: "2-digit"}).formatToParts(new Date(moment));
    const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(one => one.type === type)?.value ?? "";
    const hour = Number(part("hour"));
    // Written here: browsers differ in these words and in the space before them
    const [am, pm] = language === "ar" ? ["ص", "م"] : ["AM", "PM"];
    return `${hour % 12 || 12}:${part("minute")} ${hour < 12 ? am : pm}`;
};

const weekdayOf = (day: Day, language: string) =>
    new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-GB", {weekday: "long", timeZone: "UTC"}).format(new Date(`${day}T00:00:00Z`));

/**
 * A time with the clinic's day it belongs to, for one after midnight: «يوم السبت، 12:40 ص».
 * @param day From the server: never worked out from the moment.
 */
export const formatMoment = (moment: string, day: Day, language = current()): string =>
    i18n.getFixedT(language)("dayAndTime", {weekday: weekdayOf(day, language), time: formatTime(moment, language)});
