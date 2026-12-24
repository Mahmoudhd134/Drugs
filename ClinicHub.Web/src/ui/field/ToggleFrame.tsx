import type {ReactNode} from "react";
import {Words} from "../text/Words.tsx";
import {FieldError} from "./FieldFrame.tsx";
import {useFieldIds} from "./fieldIds.ts";
import type {FieldProps} from "./types.ts";

type Tied = { "aria-labelledby": string; "aria-describedby": string | undefined; "aria-invalid": true | undefined };

/** A switch or a checkbox with its label beside it: a press anywhere on the line counts. */
export const ToggleFrame = ({label, help, error, state, mark, atEnd, note, children}: Pick<FieldProps, "label" | "help" | "error"> & {
    /** The state in words beside the control. It repeats `aria-checked`, so a screen reader doesn't get it. */
    state?: string;
    /** Beside the state: it works. */
    mark?: ReactNode;
    /** The control at the end of the line, not before its label. */
    atEnd?: boolean;
    /** Under the line, tied to the control by the id it carries: why a press isn't done now. */
    note?: { id: string; isSaid: boolean; text: ReactNode };
    children: (tied: Tied) => ReactNode;
}) => {
    const ids = useFieldIds({help, error});
    const control = children({"aria-labelledby": ids.label, "aria-describedby": [ids.describedBy, note?.isSaid && note.id].filter(Boolean).join(" ") || undefined, "aria-invalid": error ? true : undefined});
    return (
        <div className="flex flex-col gap-2">
            <label className="flex min-h-control cursor-pointer items-center gap-3">
                {!atEnd && control}
                <span className="min-w-0 flex-1 wrap-anywhere">
                    <span id={ids.label} className="block font-label"><Words>{label}</Words></span>
                    {help && <span id={ids.help} className="block text-support text-ink-soft"><Words>{help}</Words></span>}
                </span>
                {state && <span aria-hidden className="shrink-0 text-ink-soft"><Words>{state}</Words></span>}
                {mark}
                {atEnd && control}
            </label>
            {note?.text}
            {error && <FieldError id={ids.error}>{error}</FieldError>}
        </div>
    );
};
