import {Checkbox} from "@base-ui/react/checkbox";
import {Check} from "lucide-react";
import {cx} from "../cx.ts";
import {ToggleFrame} from "./ToggleFrame.tsx";
import type {CheckboxFieldProps} from "./types.ts";

export const CheckboxField = ({checked, onChange, records, ...texts}: CheckboxFieldProps) => (
    <ToggleFrame {...texts} records={records}>
        {(tied, {isRefusing, tell}) => (
            <Checkbox.Root checked={checked} onCheckedChange={next => isRefusing ? tell() : onChange(next)} {...tied}
                           className={cx(
                               "outlined focus-ring grid size-6 shrink-0 place-items-center rounded-mark border-edge transition-colors duration-press aria-invalid:border-danger",
                               isRefusing ? "bg-sunk text-ink-soft" : "bg-surface text-on-main data-checked:border-main data-checked:bg-main",
                           )}>
                <Checkbox.Indicator><Check aria-hidden className="size-4"/></Checkbox.Indicator>
            </Checkbox.Root>
        )}
    </ToggleFrame>
);
