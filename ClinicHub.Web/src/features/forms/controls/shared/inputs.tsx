import {type ReactNode, useState} from "react";
import {Box, Button, FormControlLabel, IconButton, MenuItem, Stack, Switch, TextField} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import {useTranslation} from "react-i18next";

/* The inputs of a config editor (the properties panel): one look for every control and element. */

export const ConfigText = ({label, value, onChange, multiline, helperText}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    multiline?: boolean;
    helperText?: ReactNode;
}) => (
    <TextField size="small" fullWidth label={label} value={value} multiline={multiline} minRows={multiline ? 3 : undefined}
               helperText={helperText} onChange={event => onChange(event.target.value)}/>
);

/** A number kept between `min` and `max` once a whole value is typed. Empty is `undefined`, or stays as it was when `required`. */
export const ConfigNumber = ({label, value, onChange, min, max, step, required}: {
    label: string;
    value: number | undefined;
    onChange: (value: number | undefined) => void;
    min?: number;
    max?: number;
    step?: number;
    required?: boolean;
}) => {
    const [text, setText] = useState<string | null>(null);
    const commit = (raw: string) => {
        if (raw.trim() === "") {
            if (!required) onChange(undefined);
            return;
        }
        const parsed = Number(raw);
        if (!Number.isFinite(parsed)) return;
        onChange(Math.min(max ?? parsed, Math.max(min ?? parsed, parsed)));
    };
    return (
        <TextField size="small" fullWidth label={label} type="number" value={text ?? value ?? ""}
                   slotProps={{htmlInput: {min, max, step}}}
                   onChange={event => {
                       setText(event.target.value);
                       commit(event.target.value);
                   }}
                   onBlur={() => setText(null)}/>
    );
};

export const ConfigSwitch = ({label, checked, onChange}: {
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}) => (
    <FormControlLabel label={label} control={<Switch size="small" checked={checked} onChange={event => onChange(event.target.checked)}/>}/>
);

export const ConfigSelect = <V extends string>({label, value, onChange, options}: {
    label: string;
    value: V;
    onChange: (value: V) => void;
    options: { value: V; label: string }[];
}) => (
    <TextField select size="small" fullWidth label={label} value={value} onChange={event => onChange(event.target.value as V)}>
        {options.map(option => <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>)}
    </TextField>
);

/** A list of typed strings (a dropdown's options, say). The add button appends `newItem(position)`. */
export const ConfigList = ({label, items, onChange, newItem}: {
    label: string;
    items: string[];
    onChange: (items: string[]) => void;
    newItem: (position: number) => string;
}) => {
    const {t} = useTranslation();
    return (
        <Box role="group" aria-label={label}>
            <Stack spacing={1}>
                {items.map((item, index) => (
                    // The position is the identity here: the texts may repeat while typing
                    <Stack key={index} direction="row" spacing={0.5} alignItems="center">
                        <TextField size="small" fullWidth value={item}
                                   slotProps={{htmlInput: {"aria-label": t("forms.props.listItem", {position: index + 1})}}}
                                   onChange={event => onChange(items.map((old, i) => (i === index ? event.target.value : old)))}/>
                        <IconButton size="small" aria-label={t("forms.props.listRemove", {position: index + 1})}
                                    onClick={() => onChange(items.filter((_, i) => i !== index))}>
                            <DeleteOutlineIcon fontSize="small"/>
                        </IconButton>
                    </Stack>
                ))}
            </Stack>
            <Button size="small" startIcon={<AddIcon/>} onClick={() => onChange([...items, newItem(items.length + 1)])}>
                {t("forms.props.listAdd")}
            </Button>
        </Box>
    );
};
