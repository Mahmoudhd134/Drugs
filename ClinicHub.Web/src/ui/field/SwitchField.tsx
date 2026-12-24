import {useRef, useState} from "react";
import {Switch} from "@base-ui/react/switch";
import {StillTrying} from "../button/StillTrying.tsx";
import {WorkingMark} from "../button/WorkingMark.tsx";
import {runPress} from "../root/runPress.ts";
import {ToggleFrame} from "./ToggleFrame.tsx";
import type {SwitchFieldProps} from "./types.ts";

export const SwitchField = ({on, onChange, words, ...texts}: SwitchFieldProps) => {
    // The state comes a moment later than a second press can
    const isBusy = useRef(false);
    const [isWorking, setIsWorking] = useState(false);
    const change = async (next: boolean) => {
        if (isBusy.current) return;
        const answer = runPress(() => onChange(next));
        if (!(answer instanceof Promise)) return;
        isBusy.current = true;
        setIsWorking(true);
        await answer;
        isBusy.current = false;
        setIsWorking(false);
    };
    return (
        <ToggleFrame {...texts} atEnd state={words && (on ? words.on : words.off)} mark={isWorking && <><StillTrying/><WorkingMark sizeClassName="size-icon"/></>}>
            {tied => (
                <Switch.Root checked={on} onCheckedChange={change} aria-busy={isWorking || undefined} {...tied}
                             className="fully-round outlined focus-ring flex h-6 w-10 shrink-0 items-center border-edge bg-sunk px-edge-width transition-colors duration-press data-checked:border-main data-checked:bg-main aria-invalid:border-danger">
                    <Switch.Thumb className="fully-round size-5 bg-edge transition-transform duration-press ease-in-place data-checked:translate-x-4 data-checked:bg-on-main rtl:data-checked:-translate-x-4"/>
                </Switch.Root>
            )}
        </ToggleFrame>
    );
};
