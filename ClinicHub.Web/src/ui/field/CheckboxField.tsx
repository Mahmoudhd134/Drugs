import {Checkbox} from "@base-ui/react/checkbox";
import {Check} from "lucide-react";
import {ToggleFrame} from "./ToggleFrame.tsx";
import type {CheckboxFieldProps} from "./types.ts";

export const CheckboxField = ({checked, onChange, ...texts}: CheckboxFieldProps) => (
    <ToggleFrame {...texts}>
        {tied => (
            <Checkbox.Root checked={checked} onCheckedChange={next => onChange(next)} {...tied}
                           className="outlined focus-ring grid size-6 shrink-0 place-items-center rounded-mark border-edge bg-surface text-on-main transition-colors duration-press data-checked:border-main data-checked:bg-main aria-invalid:border-danger">
                <Checkbox.Indicator><Check aria-hidden className="size-4"/></Checkbox.Indicator>
            </Checkbox.Root>
        )}
    </ToggleFrame>
);
