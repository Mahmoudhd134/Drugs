import {Choices} from "./Choices.tsx";
import {FieldFrame, ReadOnlyField} from "./FieldFrame.tsx";
import {useFieldIds} from "./fieldIds.ts";
import type {ChoiceFieldProps} from "./types.ts";

export const ChoiceField = <T extends string | number>({options, value, onChange, layout, readOnly, ...texts}: ChoiceFieldProps<T>) => {
    const ids = useFieldIds(texts);
    if (readOnly) return <ReadOnlyField {...texts}>{options.find(option => option.value === value)?.label}</ReadOnlyField>;
    return (
        <FieldFrame ids={ids} group {...texts}>
            <Choices ids={ids} invalid={Boolean(texts.error)} options={options} value={value} onChange={onChange} layout={layout}/>
        </FieldFrame>
    );
};
