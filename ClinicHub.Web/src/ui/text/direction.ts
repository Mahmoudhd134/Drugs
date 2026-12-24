import type {Direction} from "../../i18n/languages.ts";

/** Arabic letters, or the marks only an Arabic sentence has. */
const ARABIC = /[\p{Script=Arabic}،؛؟]/u;
export const hasArabic = (text: string) => ARABIC.test(text);

/** `isWhole`: a phone number, never broken over two lines. */
export type Run = { text: string; dir?: Direction; isWhole?: boolean };

/** The direction a whole text is read in. With letters of both kinds it is a sentence of the page, whatever word comes first. */
export const directionOf = (text: string, page: Direction): Direction => {
    const [isArabic, isLatin] = [hasArabic(text), /\p{Script=Latin}/u.test(text)];
    if (isArabic !== isLatin) return isArabic ? "rtl" : "ltr";
    // «+100» and «0100 000 0184» are read like a word of Latin letters
    return !isArabic && /\d/.test(text) ? "ltr" : page;
};

const NUMBER = String.raw`\d+(?:[.,/]\d+)*(?![\d/]|[.,]\d)%?`;
const TIME = String.raw`\d{1,2}:\d{2}(?: ?[AaPp][Mm]\b)?`;
/** Groups of digits, 7 or more in all: a phone number, a date written 2026-12-24. */
const GROUPS = String.raw`(?=\+?(?:\d[ -]?){7})\+?\d{2,}(?:[ -]\d{2,})+`;
const SIGNED = String.raw`[+\u2212-]${NUMBER}`;
/** «500 mg» */
const MEASURED = String.raw`${NUMBER} ?\p{Script=Latin}{1,3}(?!\p{L})`;

/** Words of one script with what joins them, the numbers that belong to them («Panadol 500») and brackets round their like. */
const wordsOf = (script: "Arabic" | "Latin") => {
    const other = script === "Arabic" ? "Latin" : "Arabic";
    const word = String.raw`\p{Script=${script}}[\p{Script=${script}}\p{M}\d]*`;
    // A number with its own unit isn't the name's: «Ali 300 ج», «جرعة 500 mg»
    const number = String.raw`(?!${TIME}|${GROUPS}|${MEASURED})${NUMBER}(?!\d| ?(?:ج|جنيه)(?!\p{L}))`;
    return String.raw`${word}(?:[ .,'’&/+:@_-]{1,2}(?:${word}|${number})| ?\([^()\p{Script=${other}}]*\))*`;
};
const runsOf = (script: "Arabic" | "Latin") =>
    new RegExp(String.raw`(?<![\d\p{L}])(?:${GROUPS}|${TIME}|${SIGNED}|${MEASURED})|${wordsOf(script)}`, "gu");
const WHOLE = new RegExp(`^(?:${GROUPS})$`, "u");
const NUMBERS = new RegExp(String.raw`(?<![\d\p{L}])${GROUPS}`, "gu");
const RUNS = {rtl: runsOf("Latin"), ltr: runsOf("Arabic")};

/** A text with nothing in it that is read the other way: only its phone numbers stand apart. */
export const cutAtNumbers = (text: string): Run[] => cut(text, NUMBERS, () => ({isWhole: true}));

/** A text cut where it has something that is read the other way, or would be torn apart by what stands beside it. */
export const cutInRuns = (text: string, dir: Direction): Run[] =>
    cut(text, RUNS[dir], run => ({dir: directionOf(run, "ltr"), isWhole: WHOLE.test(run)}));

const cut = (text: string, pattern: RegExp, own: (run: string) => Partial<Run>): Run[] => {
    const runs: Run[] = [];
    let end = 0;
    for (const {0: run, index} of text.matchAll(pattern)) {
        if (index > end) runs.push({text: text.slice(end, index)});
        runs.push({text: run, ...own(run)});
        end = index + run.length;
    }
    if (end < text.length) runs.push({text: text.slice(end)});
    return runs;
};
