import {useTranslation} from "react-i18next";
import {cx} from "../cx.ts";

/** Why an act that records isn't done now. It is there before the press, empty, or the words wouldn't be read out. */
export const NotRecorded = ({id, told, typed}: { id: string; told: number; /** It was typed, not pressed. */ typed?: boolean }) => {
    const {t} = useTranslation();
    return <span id={id} aria-live="polite" className={cx(told > 0 ? "text-support" : "unseen")}>{told > 0 && <span key={told}>{t(typed ? "ui.notRecordedText" : "ui.notRecorded")}</span>}</span>;
};
