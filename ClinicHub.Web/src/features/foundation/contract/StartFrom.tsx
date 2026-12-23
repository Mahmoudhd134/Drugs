import {useTranslation} from "react-i18next";
import {Button} from "../../../ui/button/Button.tsx";
import type {Press} from "../../../ui/types.ts";

/** Where something new starts from. For now: from nothing. */
export const StartFrom = ({onStartEmpty}: { onStartEmpty: Press }) => {
    const {t} = useTranslation();
    return <Button kind="main" onPress={onStartEmpty}>{t("startFrom.empty")}</Button>;
};
