import {useTranslation} from "react-i18next";
import {TextField} from "../../../ui/field/TextField.tsx";
import {Words} from "../../../ui/text/Words.tsx";
import type {ClinicProfile} from "./api.ts";
import {PROFILE_FIELDS} from "./details.ts";

const nothing = () => undefined;

/** The details to read, for whoever may not change them. */
export const ClinicProfileText = ({profile}: { profile: ClinicProfile }) => {
    const {t} = useTranslation();
    return (
        <div className="flex flex-col gap-6 rounded-surface bg-surface p-4 shadow-raised tablet:p-6">
            <TextField label={t("clinicProfile.fullName")} readOnly value={profile.name} onChange={nothing}/>
            {PROFILE_FIELDS.map(field => (
                <TextField key={field} label={t(`clinicProfile.${field}`)} kind={field === "phone" ? "phone" : "text"} readOnly value={profile[field] ?? ""} onChange={nothing}/>
            ))}
            <p className="text-support text-ink-soft"><Words>{t("clinicProfile.whereShown")}</Words></p>
        </div>
    );
};
