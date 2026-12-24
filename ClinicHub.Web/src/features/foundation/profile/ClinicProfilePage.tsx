import {useState} from "react";
import {useTranslation} from "react-i18next";
import {ErrorBlock} from "../../../ui/block/ErrorBlock.tsx";
import {PageTop} from "../../../ui/frame/PageTop.tsx";
import {Loading} from "../../../ui/placeholder/Loading.tsx";
import {Placeholder} from "../../../ui/placeholder/Placeholder.tsx";
import type {Result} from "../../../ui/result/types.ts";
import {Words} from "../../../ui/text/Words.tsx";
import {PERMISSIONS, usePermissions} from "../../access/contract/usePermissions.ts";
import {useBackToSetup} from "../contract/useBackToSetup.ts";
import {ClinicProfileForm} from "./ClinicProfileForm.tsx";
import {ClinicProfileText} from "./ClinicProfileText.tsx";
import {useClinicProfile} from "./useClinicProfile.ts";

/** The clinic's details: its full name to read, the three that the clinic writes, and one "Save" that asks first. Whoever may not change them reads them. */
export const ClinicProfilePage = () => {
    const {t} = useTranslation();
    const back = useBackToSetup();
    const [result, setResult] = useState<Result | null>(null);
    const {profile, failed, askAgain, saving} = useClinicProfile();
    const mayChange = usePermissions().can(PERMISSIONS.clinic.details);
    // Taken away while they write, it takes nothing off the screen: the server refuses the save, and what they wrote stays
    const [hasForm, setHasForm] = useState(mayChange);
    if (mayChange && !hasForm) setHasForm(true);
    return (
        <>
            <PageTop back={back} result={{result, onClose: () => setResult(null)}}/>
            <div className="mx-auto flex w-full max-w-form flex-col gap-4">
                <h1 tabIndex={-1} className="text-title font-strong wrap-break-word outline-none"><Words>{t("parts.clinicProfile")}</Words></h1>
                {profile ? hasForm ? <ClinicProfileForm profile={profile} onResult={setResult} saving={saving}/> : <ClinicProfileText profile={profile}/>
                    : failed ? <ErrorBlock size="page" onTryAgain={askAgain}/>
                        : <Loading><Placeholder shape="field" count={4}/></Loading>}
            </div>
        </>
    );
};
