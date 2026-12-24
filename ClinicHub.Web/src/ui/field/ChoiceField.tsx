import {useRef} from "react";
import {cx} from "../cx.ts";
import {firstFieldIn} from "../root/focus.ts";
import {Choices} from "./Choices.tsx";
import {ClearButton} from "./ClearButton.tsx";
import {FieldFrame, ReadOnlyField} from "./FieldFrame.tsx";
import {useFieldIds} from "./fieldIds.ts";
import type {ChoiceFieldProps} from "./types.ts";

export const ChoiceField = <T extends string | number>({options, value, onChange, onClear, layout, readOnly, ...texts}: ChoiceFieldProps<T>) => {
    const ids = useFieldIds(texts);
    const choices = useRef<HTMLDivElement>(null);
    if (readOnly) return <ReadOnlyField {...texts}>{options.find(option => option.value === value)?.label}</ReadOnlyField>;
    return (
        <FieldFrame ids={ids} group {...texts}>
            <div className="flex flex-wrap items-center gap-2">
                <div ref={choices} className={cx("min-w-0", layout === "under" && "w-full")}><Choices ids={ids} invalid={Boolean(texts.error)} options={options} value={value} onChange={onChange} layout={layout}/></div>
                {onClear && (
                    <ClearButton of={texts.label} isEmpty={value === null} onPress={() => {
                        if (choices.current) firstFieldIn(choices.current)?.focus({preventScroll: true});
                        onClear();
                    }}/>
                )}
            </div>
        </FieldFrame>
    );
};
