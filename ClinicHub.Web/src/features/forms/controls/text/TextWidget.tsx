import {TextField} from "@mui/material";
import type {ControlWidgetProps} from "../types.ts";
import type {TextConfig} from "./index.ts";

export const TextWidget = ({id, value, onChange, onBlur, disabled, invalid, config}: ControlWidgetProps<TextConfig>) => (
    <TextField id={id} size="small" fullWidth value={(value as string | undefined) ?? ""} disabled={disabled} error={invalid}
               placeholder={config.placeholder} slotProps={{htmlInput: {maxLength: config.maxLength}}}
               onChange={event => onChange(event.target.value === "" ? undefined : event.target.value)} onBlur={onBlur}/>
);
