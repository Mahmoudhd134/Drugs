import {useCallback, useContext, useEffect, useRef, useState} from "react";
import {OfflineContext} from "../../../ui/root/offline.ts";
import {runPress} from "../../../ui/root/runPress.ts";
import type {Done} from "../../../ui/types.ts";

/**
 * `saving` also while the person types: what is on the screen isn't kept yet. `unknown`: the answer never came. `offline`: there is no
 * internet, so nothing was tried; it is saved when it is back.
 */
export type SaveState = "rest" | "saving" | "saved" | "failed" | "unknown" | "offline";

export type SaveItself<T> = {
    state: SaveState;
    /** For each change of what is typed. */
    change: (value: T) => void;
    /** After `failed` and `unknown`: the same text again. */
    tryAgain: () => Promise<Done>;
};

/** Typing has stopped after this long without a change. */
const STOPPED_AFTER = 800;

/**
 * Long writing saves itself when typing stops, and at once when the screen is left. One save at a time, always the newest
 * text; `saved` only when what is on the screen was saved. `save` answers like every act; what wasn't surely saved stays for
 * `tryAgain` and the next change. With no internet nothing is tried: the text waits for it, as long as the screen is there.
 */
export const useSaveItself = <T>(save: (value: T) => Done | Promise<Done>): SaveItself<T> => {
    const [state, setState] = useState<SaveState>("rest");
    const latestSave = useRef(save);
    useEffect(() => {
        latestSave.current = save;
    });
    const isOffline = useContext(OfflineContext);
    const latestOffline = useRef(isOffline);
    const waiting = useRef<{ value: T } | null>(null);
    const timer = useRef<number | undefined>(undefined);
    const isSaving = useRef(false);

    const saveNow = useCallback(async (): Promise<Done> => {
        window.clearTimeout(timer.current);
        timer.current = undefined;
        if (isSaving.current) return;
        while (waiting.current && timer.current === undefined) {
            if (latestOffline.current) {
                setState("offline");
                return "notDone";
            }
            const taken: { value: T } = waiting.current;
            waiting.current = null;
            isSaving.current = true;
            setState("saving");
            const outcome = await runPress(() => latestSave.current(taken.value));
            isSaving.current = false;
            // Something newer was typed meanwhile: it is saved next, and only then is there something to say
            if (waiting.current) continue;
            if (outcome) waiting.current = taken;
            setState(outcome === "notDone" ? "failed" : outcome ?? "saved");
            return outcome;
        }
    }, []);

    const change = useCallback((value: T) => {
        waiting.current = {value};
        setState(latestOffline.current ? "offline" : "saving");
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => void saveNow(), STOPPED_AFTER);
    }, [saveNow]);

    useEffect(() => {
        latestOffline.current = isOffline;
        // The internet is back: what waited for it goes now, unless the person is still typing
        if (!isOffline && state === "offline" && timer.current === undefined) void saveNow();
    }, [isOffline, state, saveNow]);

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
