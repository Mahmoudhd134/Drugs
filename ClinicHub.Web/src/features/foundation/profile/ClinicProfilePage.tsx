import {useTranslation} from "react-i18next";
import {PageTop} from "../../../ui/frame/PageTop.tsx";
import {Words} from "../../../ui/text/Words.tsx";
import {useBackToSetup} from "../contract/useBackToSetup.ts";

/** The clinic's details: its full name to read, the three that the clinic writes, and one "Save" that asks first. */
export const ClinicProfilePage = () => {
    const {t} = useTranslation();
    const back = useBackToSetup();
    return (
        <>
            <PageTop back={back}/>
            <h1 className="text-title font-strong"><Words>{t("parts.clinicProfile")}</Words></h1>
        </>
    );
};
