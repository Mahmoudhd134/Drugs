import {useId} from "react";
import {useCannotRecord} from "../root/offline.ts";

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
