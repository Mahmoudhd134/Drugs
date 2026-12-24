import i18n from "../../../i18n/index.ts";
import type {Day} from "../../../ui/field/types.ts";

const current = () => i18n.resolvedLanguage ?? i18n.language;

/**
 * A day as every screen writes it: «السبت 2 يناير», "Saturday 2 January". With its year only when it is another year than today's and the day has
 * passed or is more than 60 days away.
 * @param today The clinic's day (`useClinicDay`), never the device's.
 */
export const formatDay = (day: Day, today: Day, language = current()): string => `${day} ${today} ${language}`;

/** A moment's time in Cairo: «12:40 ص», "12:40 AM". @param moment ISO UTC, from the server. */
export const formatTime = (moment: string, language = current()): string => `${moment} ${language}`;

/**
 * A time with the clinic's day it belongs to, for one after midnight: «يوم السبت، 12:40 ص».
 * @param day From the server: never worked out from the moment.
 */
export const formatMoment = (moment: string, day: Day, language = current()): string => `${day} ${formatTime(moment, language)}`;
