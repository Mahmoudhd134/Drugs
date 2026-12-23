import {useCallback, useEffect, useRef, useState} from "react";

/** `saving` also while the person types: what is on the screen isn't kept yet. */
export type SaveState = "rest" | "saving" | "saved" | "failed";

export type SaveItself<T> = {
    state: SaveState;
    /** For each change of what is typed. */
    change: (value: T) => void;
    /** After `failed`: the same text again. */
    tryAgain: () => Promise<void>;
};

/** Typing has stopped after this long without a change. */
const STOPPED_AFTER = 800;

/**
 * Long writing saves itself when typing stops, and at once when the screen is left. One save at a time, always the newest
 * text; `saved` only when what is on the screen was saved. A save that fails keeps its text for `tryAgain` and the next change.
 */
export const useSaveItself = <T>(save: (value: T) => Promise<unknown>): SaveItself<T> => {
    const [state, setState] = useState<SaveState>("rest");
    const latestSave = useRef(save);
    useEffect(() => {
        latestSave.current = save;
    });
    const waiting = useRef<{ value: T } | null>(null);
    const timer = useRef<number | undefined>(undefined);
    const isSaving = useRef(false);

    const saveNow = useCallback(async () => {
        window.clearTimeout(timer.current);
        timer.current = undefined;
        if (isSaving.current) return;
        while (waiting.current && timer.current === undefined) {
            const taken: { value: T } = waiting.current;
            waiting.current = null;
            isSaving.current = true;
            setState("saving");
            let isWell = true;
            try {
                await latestSave.current(taken.value);
            } catch {
                isWell = false;
            }
            isSaving.current = false;
            // Something newer was typed meanwhile: it is saved next, and only then is there something to say
            if (waiting.current) continue;
            if (!isWell) waiting.current = taken;
            setState(isWell ? "saved" : "failed");
            return;
        }
    }, []);

    const change = useCallback((value: T) => {
        waiting.current = {value};
        setState("saving");
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => void saveNow(), STOPPED_AFTER);
    }, [saveNow]);

    // Leaving the screen, or the tab: what was typed isn't lost
    useEffect(() => {
        const onHidden = () => {
            if (document.visibilityState === "hidden" && timer.current !== undefined) void saveNow();
        };
        document.addEventListener("visibilitychange", onHidden);
        return () => {
            document.removeEventListener("visibilitychange", onHidden);
            if (timer.current !== undefined) void saveNow();
        };
    }, [saveNow]);

    return {state, change, tryAgain: saveNow};
};
