import {useEffect, useState} from "react";
import {useTranslation} from "react-i18next";
import {cx} from "../cx.ts";

const SOON = 3000;

/** Beside a button that works: words when the answer takes long. It is there from the press, empty, or they wouldn't be read out. */
export const StillTrying = () => {
    const {t} = useTranslation();
    const [isLong, setIsLong] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setIsLong(true), SOON);
        return () => clearTimeout(timer);
    }, []);
    return <span aria-live="polite" className={cx(isLong ? "text-support" : "unseen")}>{isLong && t("ui.stillTrying")}</span>;
};
