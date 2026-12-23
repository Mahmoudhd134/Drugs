import type {ReactNode} from "react";
import {useLanguage} from "../../../src/hooks/useLanguage.ts";

export type Say = (ar: string, en: string) => string;

/** The content of an example, written in both languages beside each other. */
export const InLanguage = ({children}: { children: (say: Say) => ReactNode }) => {
    const {language} = useLanguage();
    return children((ar, en) => language === "ar" ? ar : en);
};
