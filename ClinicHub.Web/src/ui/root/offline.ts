import {createContext, useContext, useState} from "react";

/** Whether the Frame round it is offline. */
export const OfflineContext = createContext(false);

/** An act that records something, with no internet: it isn't done, and the press says why. */
export const useCannotRecord = (records: boolean | undefined) => {
    const isOffline = useContext(OfflineContext);
    const cannotRecord = isOffline && Boolean(records);
    /** How many presses were answered with the reason: each one is read out. */
    const [told, setTold] = useState(0);
    if (!cannotRecord && told > 0) setTold(0);
    return {cannotRecord, told, tell: () => setTold(count => count + 1)};
};
