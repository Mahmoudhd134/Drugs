import i18n from "../../../i18n/index.ts";

const current = () => i18n.resolvedLanguage ?? i18n.language;

/** `paper`: also a message, where the patient alone reads it: «1,250 ج.م». `read`: what a screen reader hears, «1,250 جنيه» (`Amount`). */
export type AmountPlace = "screen" | "paper" | "read";
const TEXTS = {screen: "amount", paper: "amountOnPaper", read: "amountRead"} as const;

/** An amount of money: «300 ج», "EGP 300" on a screen, «300 ج.م» on paper in both languages. Digits 0 to 9, a comma for thousands, piastres only when there are any. */
export const formatAmount = (amount: number, language = current(), place: AmountPlace = "screen") => {
    const piastres = Math.round(amount * 100);
    const digits = piastres % 100 === 0 ? 0 : 2;
    const number = new Intl.NumberFormat("en", {minimumFractionDigits: digits, maximumFractionDigits: digits}).format(piastres / 100);
    return i18n.getFixedT(language)(TEXTS[place], {amount: number});
};
