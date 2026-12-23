import {useTranslation} from "react-i18next";
import {useLanguage} from "../../hooks/useLanguage.ts";
import {NumberBox} from "./NumberBox.tsx";
import type {MoneyFieldProps} from "./types.ts";

export const MoneyField = (props: MoneyFieldProps) => {
    const {t} = useTranslation();
    const {language} = useLanguage();
    // «300 ج», "EGP 300"
    return <NumberBox {...props} unit={{shown: t("ui.currency"), read: t("ui.currencyRead"), first: language === "en"}}/>;
};
