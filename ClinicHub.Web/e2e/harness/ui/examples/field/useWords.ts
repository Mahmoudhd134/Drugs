import {useLanguage} from "../../../../../src/hooks/useLanguage.ts";

/** Picks the text of the language that is on: `w("العمر", "Age")`. */
export const useWords = () => {
    const {language} = useLanguage();
    return (ar: string, en: string) => language === "ar" ? ar : en;
};
