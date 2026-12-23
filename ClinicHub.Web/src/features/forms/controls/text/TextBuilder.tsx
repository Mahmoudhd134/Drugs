import {TextField} from "@mui/material";
import type {BuilderProps} from "../types.ts";
import type {TextConfig} from "./index.ts";

export const TextBuilder = ({field}: BuilderProps<TextConfig>) => (
    <TextField size="small" fullWidth disabled placeholder={field.config.placeholder} slotProps={{htmlInput: {"aria-hidden": true, tabIndex: -1}}}/>
);
