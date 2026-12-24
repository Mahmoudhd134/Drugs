import {useCallback, useEffect, useRef, useState} from "react";
import type {Outcome} from "../../../ui/types.ts";
import {type Announced, type ReadPlace} from "./places.ts";
import {MORE_SETUP_LINES, SETUP_LINES, type SetupLine} from "./parts.ts";

const ORDER: readonly SetupLine[] = [...SETUP_LINES, ...MORE_SETUP_LINES];
const inOrder = <T>(entries: readonly Announced<T>[]) =>
    [...entries].sort((a, b) => ORDER.indexOf(a.line) - ORDER.indexOf(b.line));

export type AnnouncedState<T> = {
    /** In the fixed order of the lines. `undefined`: not here yet. */
    entries: readonly Announced<T>[] | undefined;
    /** The whole place couldn't be read. */
    failed: boolean;
    /** Asks all of them again. */
    askAll: () => Promise<Outcome>;
    /** Asks one line again; what the others said stays as it is. It ends when the answer is on the screen. */
    askAgain: (line: SetupLine) => Promise<Outcome>;
};

/** Reads a place once, when the screen opens. Another question is another screen: give it its own `key`. */
export const useAnnounced = <T>(read: ReadPlace<T>): AnnouncedState<T> => {
    const [entries, setEntries] = useState<readonly Announced<T>[]>();
    const [failed, setFailed] = useState(false);
    const ask = useRef(read);
    useEffect(() => {
        ask.current = read;
    });

    const askAll = useCallback(async (): Promise<Outcome> => {
        try {
            setEntries(inOrder(await ask.current()));
            setFailed(false);
        } catch {
            setFailed(true);
            return "notDone";
        }
    }, []);
    useEffect(() => {
        void askAll();
    }, [askAll]);

    const askAgain = useCallback(async (line: SetupLine): Promise<Outcome> => {
        let answer: readonly Announced<T>[];
        try {
            answer = await ask.current(line);
        } catch {
            // Still not shown: its line keeps saying so
            return "notDone";
        }
        setEntries(was => inOrder([...(was ?? []).filter(entry => entry.line !== line), ...answer.filter(entry => entry.line === line)]));
        if (answer.some(entry => entry.line === line && entry.failed)) return "notDone";
    }, []);

    return {entries, failed, askAll, askAgain};
};
