import {type KeyboardEvent, useId} from "react";
import {useCannotRecord} from "../root/offline.ts";

/**
 * For the keys that would open or change a field: each press gives the reason, and the part under it doesn't hear of it. It
 * would pass over what looks disabled, or count its own open and closed.
 */
export const refuseKeys = (keys: readonly string[], tell: () => void) => {
    const refuse = (event: KeyboardEvent) => {
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        if (event.type === "keydown" && !event.repeat) tell();
    };
    return {onKeyDownCapture: refuse, onKeyUpCapture: refuse};
};

/**
 * A field that saves by itself, with no internet: its value stays, a press changes nothing and says why. `describedBy`: with
 * the reason, once it was said. What was pressed before the internet went still works.
 */
export const useRefusal = (records: boolean | undefined, describedBy: string | undefined, isWorking = false) => {
    const id = useId();
    const {cannotRecord, told, tell} = useCannotRecord(records);
    const isRefusing = cannotRecord && !isWorking;
    return {isRefusing, tell, reason: isRefusing ? {id, told} : null, describedBy: isRefusing && told > 0 ? [describedBy, id].filter(Boolean).join(" ") : describedBy};
};
