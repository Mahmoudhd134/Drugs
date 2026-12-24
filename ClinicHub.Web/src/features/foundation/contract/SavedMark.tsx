import {Check} from "lucide-react";
import {useTranslation} from "react-i18next";
import {Button} from "../../../ui/button/Button.tsx";
import type {SaveItself} from "./useSaveItself.ts";

/** The one mark of a screen that saves itself (`useSaveItself`): being saved, saved, not saved yet with "try again", or not recorded for want of internet. */
export const SavedMark = ({state, tryAgain}: Pick<SaveItself<never>, "state" | "tryAgain">) => {
    const {t} = useTranslation();
    const isOpen = state === "failed" || state === "unknown";
    return (
        <div className="flex min-h-control-line flex-wrap items-center gap-x-3 gap-y-1 text-support text-ink-soft">
            {state === "saving" && <span>{t("saveItself.saving")}</span>}
            {/* Here from the start, so that its words are read out. What is still being saved isn't: it would be at each pause */}
            <p role="status" className="flex items-center gap-1">
                {state === "saved" && <><Check className="size-icon" aria-hidden/><span>{t("saveItself.saved")}</span></>}
                {state === "offline" && <span className="text-ink">{t("saveItself.offline")}</span>}
                {isOpen && <span className="text-ink">{t(`saveItself.${state}`)}</span>}
            </p>
            {isOpen && <Button size="line" records onPress={tryAgain}>{t("saveItself.tryAgain")}</Button>}
        </div>
    );
};
