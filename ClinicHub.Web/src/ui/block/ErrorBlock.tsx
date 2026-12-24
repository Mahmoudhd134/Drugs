import {useTranslation} from "react-i18next";
import {Button} from "../button/Button.tsx";
import {Words} from "../text/Words.tsx";
import type {ErrorBlockProps} from "./types.ts";

export const ErrorBlock = ({text, onTryAgain}: ErrorBlockProps) => {
    const {t} = useTranslation();
    return (
        <div className="flex flex-col items-start gap-3">
            <p role="alert"><Words>{text ?? t("ui.notShown")}</Words></p>
            <Button onPress={onTryAgain}>{t("ui.tryAgain")}</Button>
        </div>
    );
};
