/** What a clinic is, before its own name: never its letter. */
const GENERAL = new Set([
    "عيادة", "عياده", "عيادات", "مركز", "مجمع", "د", "ال",
    "clinic", "clinics", "center", "centre", "complex", "dr", "the", "al", "el",
]);
/** A letter or a digit with its marks, or a whole emoji, however many characters it is written with. */
const READABLE = /\p{RI}\p{RI}|\p{Extended_Pictographic}(?:\p{EMod}|\uFE0F)*(?:\u200D\p{Extended_Pictographic}(?:\p{EMod}|\uFE0F)*)*|[\p{L}\p{N}]\p{M}*/u;

const firstOf = (word: string) => READABLE.exec(word)?.[0].toUpperCase();

/**
 * What stands in place of a logo: the first letter of the clinic's own name («عيادة د. أحمد» gives «أ»). A name with nothing of
 * its own gives its first letter.
 */
export const clinicLetter = (name: string): string => {
    const words = name.normalize("NFC").split(/[\s.,،:/_\-\u2010-\u2015]+/u).filter(firstOf);
    for (const word of words) {
        // «النور» is «نور»; what is left may be general too («المركز»)
        const own = word.replace(/^[^\p{L}\p{N}]*ال(?=\p{L})/u, "");
        if (![word, own].some(form => GENERAL.has(form.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase()))) return firstOf(own)!;
    }
    return firstOf(name.normalize("NFC")) ?? "";
};
