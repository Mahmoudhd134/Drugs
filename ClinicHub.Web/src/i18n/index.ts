import i18n, {createInstance, type i18n as I18n} from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import {initReactI18next} from "react-i18next";
import en from "./locales/en/index.ts";
import ar from "./locales/ar/index.ts";
import {DEFAULT_LANGUAGE, getLanguage, type LanguageCode, LANGUAGES} from "./languages.ts";
import {formatCount} from "./numbers.ts";

const TEXTS = {
    resources: {
        en: {translation: en},
        ar: {translation: ar},
    },
    supportedLngs: LANGUAGES.map(l => l.code),
    fallbackLng: DEFAULT_LANGUAGE,
    load: "languageOnly",
    interpolation: {escapeValue: false},
} as const;

void i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        ...TEXTS,
        detection: {
            order: ["localStorage", "navigator"],
            lookupLocalStorage: "language",
            caches: ["localStorage"],
        },
    });

// `{{count, count}}`: grouped Latin digits in both languages (design M1.7 D9); a value that isn't a number (a
// placeholder such as «العدد») is shown as given
const addFormats = ({services}: I18n) => services.formatter?.add("count", (value: unknown, lng: string | undefined) =>
    typeof value === "number" || (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value)))
        ? formatCount(Number(value), lng ?? DEFAULT_LANGUAGE)
        : String(value));
addFormats(i18n);

/** The same texts in one language, whatever the page's is: for a preview. Changes nothing for the page and keeps nothing. */
export const createLanguage = (language: LanguageCode): I18n => {
    const inside = createInstance();
    void inside.init({...TEXTS, lng: language, initAsync: false});
    addFormats(inside);
    return inside;
};

// Keep <html lang/dir> in sync so the browser, fonts and screen readers follow the language
const applyToDocument = (code: string | undefined) => {
    const language = getLanguage(code);
    document.documentElement.lang = language.code;
    document.documentElement.dir = language.dir;
};
applyToDocument(i18n.resolvedLanguage);
i18n.on("languageChanged", applyToDocument);

export default i18n;
