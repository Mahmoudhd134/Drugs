import {useHref, useLocation, useNavigate} from "react-router-dom";
import {useTranslation} from "react-i18next";
import type {BackButtonProps} from "../../../ui/frame/types.ts";
import {isFromSetup, SETUP_PATH} from "../setup/setupPlace.ts";

/** The back button of a page that hangs on a line of the setup page (`<PageTop back={…}/>`): to the same place there. */
export const useBackToSetup = (): BackButtonProps => {
    const {t} = useTranslation();
    const navigate = useNavigate();
    const {state} = useLocation();
    return {
        children: t("parts.setup"),
        href: useHref(SETUP_PATH),
        onNavigate: () => isFromSetup(state) ? navigate(-1) : navigate(SETUP_PATH),
    };
};
