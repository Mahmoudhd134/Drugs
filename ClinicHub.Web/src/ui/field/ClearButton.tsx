import {useTranslation} from "react-i18next";
import {Button} from "../button/Button.tsx";
import {cx} from "../cx.ts";

/** Empties a choice. Its place is kept while there is nothing to empty, so nothing moves when it comes. */
export const ClearButton = ({of, isEmpty, records, onPress}: { of: string; isEmpty: boolean; records?: boolean; onPress: () => void }) => {
    const {t} = useTranslation();
    return (
        <span className={cx("shrink-0", isEmpty && "invisible")}>
            <Button kind="quiet" records={records} name={t("ui.clearOf", {name: of})} onPress={onPress}>{t("ui.clear")}</Button>
        </span>
    );
};
