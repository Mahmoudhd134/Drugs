import {Switch} from "@base-ui/react/switch";
import {ToggleFrame} from "./ToggleFrame.tsx";
import type {SwitchFieldProps} from "./types.ts";

export const SwitchField = ({on, onChange, words, ...texts}: SwitchFieldProps) => (
    <ToggleFrame {...texts} atEnd state={words && (on ? words.on : words.off)}>
        {tied => (
            <Switch.Root checked={on} onCheckedChange={next => onChange(next)} {...tied}
                         className="fully-round outlined focus-ring flex h-6 w-10 shrink-0 items-center border-edge bg-sunk px-edge-width transition-colors duration-press data-checked:border-main data-checked:bg-main aria-invalid:border-danger">
                <Switch.Thumb className="fully-round size-5 bg-edge transition-transform duration-press ease-in-place data-checked:translate-x-4 data-checked:bg-on-main rtl:data-checked:-translate-x-4"/>
            </Switch.Root>
        )}
    </ToggleFrame>
);
