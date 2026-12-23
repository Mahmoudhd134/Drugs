import {Stack} from "@mui/material";
import {useTranslation} from "react-i18next";
import {ConfigNumber, ConfigText} from "../shared/inputs.tsx";
import type {ConfigEditorProps} from "../types.ts";
import type {TextConfig} from "./index.ts";

export const TextConfigEditor = ({config, onChange}: ConfigEditorProps<TextConfig>) => {
    const {t} = useTranslation();
    return (
        <Stack spacing={1.5}>
            <ConfigText label={t("forms.props.placeholder")} value={config.placeholder} onChange={placeholder => onChange({placeholder})}/>
            <ConfigNumber label={t("forms.props.minLength")} min={0} value={config.minLength} onChange={minLength => onChange({minLength})}/>
            <ConfigNumber label={t("forms.props.maxLength")} min={0} value={config.maxLength} onChange={maxLength => onChange({maxLength})}/>
        </Stack>
    );
};
