import {useTranslation} from "react-i18next";
import {cx} from "../cx.ts";

/** Why an act that records isn't done now. It is there before the press, empty, or the words wouldn't be read out. */
export const NotRecorded = ({id, told}: { id: string; told: number }) => {
    const {t} = useTranslation();
    return <span id={id} aria-live="polite" className={cx(told > 0 ? "text-support" : "unseen")}>{told > 0 && <span key={told}>{t("ui.notRecorded")}</span>}</span>;
};
