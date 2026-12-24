import {FieldFrame, ReadOnlyField} from "./FieldFrame.tsx";
import {useFieldIds} from "./fieldIds.ts";
import {SearchBox} from "./SearchBox.tsx";
import type {SearchFieldProps} from "./types.ts";

export const SearchField = <T, >({label, help, error, optional, readOnly, onLeave, ...search}: SearchFieldProps<T>) => {
    const texts = {label, help, error, optional};
    const ids = useFieldIds(texts);
    if (readOnly) return <ReadOnlyField {...texts}>{search.text}</ReadOnlyField>;
    return (
        <FieldFrame ids={ids} {...texts} onLeave={onLeave}>
            <SearchBox ids={ids} invalid={Boolean(error)} {...search}/>
        </FieldFrame>
    );
};
