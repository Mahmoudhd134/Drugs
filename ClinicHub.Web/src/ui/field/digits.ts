/** Arabic (٠–٩) and Persian (۰–۹) digits as 0 to 9; everything else as it is. */
export const latinDigits = (text: string) =>
    text.replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 0xF));

export const onlyDigits = (text: string) => latinDigits(text).replace(/\D/g, "");

/** A phone number as it is kept: digits, and a `+` when it stands before the first of them. */
export const phoneDigits = (text: string) =>
    (/^[^\d]*\+/.test(latinDigits(text)) ? "+" : "") + onlyDigits(text);

/** The same, but a text with letters stays as it was typed: the page then says that it is no number. */
export const phoneOrText = (text: string) => /\p{L}/u.test(text) ? latinDigits(text) : phoneDigits(text);

/** A mobile number as it is read: «0100 000 0184». Any other number stays as it is kept. */
export const phoneInGroups = (phone: string) => phone.replace(/^(0\d{3})(\d{3})(\d{4})$/, "$1 $2 $3");

/**
 * What a number field shows while someone types: digits, commas, one point, and a minus where numbers below zero are
 * allowed. Digits past `decimals` are refused, never joined to the number: «12.5» in a field of whole numbers is 12, not 125.
 */
export const numberDraft = (text: string, decimals: number, belowZero: boolean) => {
    const plain = latinDigits(text)
        // A unit pasted with the number («300 ج.م») goes with its own points
        .replace(/\p{L}[\p{L}\p{M}.]*/gu, "")
        .replace(/٫/g, ".")
        .replace(/[٬،]/g, ",")
        .replace(/\u2212/g, "-")
        .replace(/[^\d.,-]/g, "");
    const minus = belowZero && plain.startsWith("-") ? "-" : "";
    const [whole, ...after] = plain.replace(/-/g, "").split(".");
    return minus + whole + (after.length > 0 ? `.${after.join("").replace(/,/g, "").slice(0, decimals)}` : "");
};

/** The number of a draft; `null` while it has no digit. A comma is for thousands, but a point in «12,5». */
export const numberOf = (draft: string, decimals: number) => {
    const [whole, after = ""] = draft.replace(/^(-?\d*),(\d{0,2})$/, "$1.$2").replace(/,/g, "").split(".");
    const text = `${whole}.${after.slice(0, decimals)}`;
    return /\d/.test(text) ? Number(text) : null;
};

/** Puts the cleaned text in the field, with the caret after the same characters as before. */
export const cleanInPlace = (input: HTMLInputElement, clean: (text: string) => string) => {
    const typed = input.value;
    const cleaned = clean(typed);
    if (cleaned !== typed) {
        const caret = clean(typed.slice(0, input.selectionStart ?? typed.length)).length;
        input.value = cleaned;
        input.setSelectionRange(caret, caret);
    }
    return cleaned;
};
