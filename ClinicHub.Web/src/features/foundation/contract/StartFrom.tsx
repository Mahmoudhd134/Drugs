import {useTranslation} from "react-i18next";
import {Button} from "../../../ui/button/Button.tsx";
import type {Press} from "../../../ui/types.ts";

/** Where something new starts from. For now: from nothing. `records`: starting already saves something. */
export const StartFrom = ({onStartEmpty, records}: { onStartEmpty: Press; records?: boolean }) => {
    const {t} = useTranslation();
    return <Button kind="main" records={records} onPress={onStartEmpty}>{t("startFrom.empty")}</Button>;
};
