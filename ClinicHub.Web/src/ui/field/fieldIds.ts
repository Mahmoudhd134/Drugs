import {useId} from "react";
import type {FieldProps} from "./types.ts";

export type Texts = Pick<FieldProps, "label" | "help" | "error" | "optional" | "onLeave">;

/** The ids that tie a field to its label, its help and its error, for the control and its {@link FieldFrame}. */
export const useFieldIds = ({help, error, optional}: Omit<Texts, "label">) => {
    const id = useId();
    const ids = {control: id, label: `${id}-label`, optional: `${id}-optional`, help: `${id}-help`, error: `${id}-error`};
    const describedBy = [optional && ids.optional, help && ids.help, error && ids.error].filter(Boolean).join(" ");
    return {...ids, describedBy: describedBy || undefined};
};
export type FieldIds = ReturnType<typeof useFieldIds>;

/** Marks what belongs to a field but is drawn elsewhere (its list), so that going there isn't leaving the field. */
export const partOfField = (ids: FieldIds) => ({"data-field-part": ids.control});
