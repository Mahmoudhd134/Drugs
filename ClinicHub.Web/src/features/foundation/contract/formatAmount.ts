import i18n from "../../../i18n/index.ts";

/** An amount of money on a screen: «300 ج», "EGP 300". Digits 0 to 9, a comma for thousands, piastres only when there are any. */
export const formatAmount = (amount: number, language = i18n.resolvedLanguage ?? i18n.language) => {
    const piastres = Math.round(amount * 100);
    const digits = piastres % 100 === 0 ? 0 : 2;
    const number = new Intl.NumberFormat("en", {minimumFractionDigits: digits, maximumFractionDigits: digits}).format(piastres / 100);
    return i18n.getFixedT(language)("amount", {amount: number});
};
