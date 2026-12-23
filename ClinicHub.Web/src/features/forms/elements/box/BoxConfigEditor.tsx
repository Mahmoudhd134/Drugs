import {Stack} from "@mui/material";
import {useTranslation} from "react-i18next";
import {ConfigNumber, ConfigSelect, ConfigSwitch, ConfigText} from "../../controls/shared/inputs.tsx";
import type {ConfigEditorProps} from "../../controls/types.ts";
import type {BoxConfig} from "./index.ts";

export const BoxConfigEditor = ({config, onChange}: ConfigEditorProps<BoxConfig>) => {
    const {t} = useTranslation();
    const option = <V extends string>(value: V) => ({value, label: t(`forms.box.${value}`)});
    return (
        <Stack spacing={1.5}>
            <ConfigText label={t("forms.props.title")} value={config.title} onChange={title => onChange({title})}/>
            <ConfigSelect label={t("forms.box.layout")} value={config.layout} onChange={layout => onChange({layout})}
                          options={[option("stack"), option("row"), option("grid")]}/>
            {config.layout === "grid" &&
                <ConfigNumber required label={t("forms.box.columns")} min={1} max={24} value={config.columns}
                              onChange={columns => columns !== undefined && onChange({columns})}/>}
            <ConfigNumber required label={t("forms.box.gap")} min={0} max={64} value={config.gap}
                          onChange={gap => gap !== undefined && onChange({gap})}/>
            <ConfigSelect label={t("forms.box.justify")} value={config.justify} onChange={justify => onChange({justify})}
                          options={[option("start"), option("center"), option("end"), option("space-between")]}/>
            <ConfigSelect label={t("forms.box.align")} value={config.align} onChange={align => onChange({align})}
                          options={[option("stretch"), option("start"), option("center"), option("end")]}/>
            {config.layout === "row" && <ConfigSwitch label={t("forms.box.wrap")} checked={config.wrap} onChange={wrap => onChange({wrap})}/>}
            <ConfigSwitch label={t("forms.box.collapseOnNarrow")} checked={config.collapseOnNarrow}
                          onChange={collapseOnNarrow => onChange({collapseOnNarrow})}/>
        </Stack>
    );
};
