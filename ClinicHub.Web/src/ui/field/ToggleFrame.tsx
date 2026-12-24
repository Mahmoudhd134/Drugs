import type {ReactNode} from "react";
import {ignoreHeld} from "../root/heldKey.ts";
import {NotRecorded} from "../root/NotRecorded.tsx";
import {Words} from "../text/Words.tsx";
import {FieldError} from "./FieldFrame.tsx";
import {useFieldIds} from "./fieldIds.ts";
import {useRefusal} from "./useRefusal.ts";
import type {FieldProps} from "./types.ts";

type Tied = { "aria-disabled": true | undefined; "aria-labelledby": string; "aria-describedby": string | undefined; "aria-invalid": true | undefined };

/** A switch or a checkbox with its label beside it: a press anywhere on the line counts. */
export const ToggleFrame = ({label, help, error, state, mark, atEnd, records, isWorking, children}: Pick<FieldProps, "label" | "help" | "error"> & {
    /** The state in words beside the control. It repeats `aria-checked`, so a screen reader doesn't get it. */
    state?: string;
    /** Beside the state: it works. */
    mark?: ReactNode;
    /** The control at the end of the line, not before its label. */
    atEnd?: boolean;
    /** It records something and there is no internet (`records`). */
    records?: boolean;
    isWorking?: boolean;
    children: (tied: Tied, refusal: Pick<ReturnType<typeof useRefusal>, "isRefusing" | "tell">) => ReactNode;
}) => {
    const ids = useFieldIds({help, error});
    const {isRefusing, tell, reason, describedBy} = useRefusal(records, ids.describedBy, isWorking);
    const control = children(
        {"aria-labelledby": ids.label, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined, "aria-disabled": isRefusing || undefined},
        {isRefusing, tell},
    );
    return (
        <div className="flex flex-col gap-2">
            <label onKeyDownCapture={ignoreHeld} className="flex min-h-control cursor-pointer items-center gap-3">
                {!atEnd && control}
                <span className="min-w-0 flex-1 wrap-anywhere">
                    <span id={ids.label} className="block font-label"><Words>{label}</Words></span>
                    {help && <span id={ids.help} className="block text-support text-ink-soft"><Words>{help}</Words></span>}
                </span>
                {state && <span aria-hidden className="shrink-0 text-ink-soft"><Words>{state}</Words></span>}
                {mark}
                {atEnd && control}
            </label>
            {reason && <NotRecorded {...reason}/>}
            {error && <FieldError id={ids.error}>{error}</FieldError>}
        </div>
    );
};
