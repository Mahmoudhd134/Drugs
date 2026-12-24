import {useTranslation} from "react-i18next";
import {CircleAlert} from "lucide-react";
import {Button} from "../button/Button.tsx";
import {cx} from "../cx.ts";
import {Words} from "../text/Words.tsx";
import {InPlace} from "./InPlace.tsx";
import type {MainButtonProps} from "./types.ts";

export const MainButton = ({leave, kind = "main", width = "list", problems = 0, ...button}: MainButtonProps) => {
    const {t} = useTranslation();
    return (
        <InPlace name="mainButton">
            <div className={cx("flex flex-wrap items-center gap-3", width === "form" && "computer:mx-auto computer:max-w-form")}>
                {/* Over the button on the phone, after it on the computer. Here from the first, or nobody hears it come */}
                <div role="status" className={cx(problems > 0 ? "max-computer:w-full computer:order-last" : "contents")}>
                    {problems > 0 && <p className="flex items-start gap-2 text-danger-ink"><CircleAlert className="size-icon" aria-hidden/><span className="min-w-0 wrap-break-word"><Words>{t("ui.fieldsToFix", {count: problems})}</Words></span></p>}
                </div>
                <div className="min-w-0 max-computer:flex-1"><Button {...button} kind={kind} size="big" wide/></div>
                {leave && <Button kind="quiet" size="big" name={leave.name} records={leave.records} onPress={leave.onPress}>{leave.label}</Button>}
            </div>
        </InPlace>
    );
};
