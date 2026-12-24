import {useRef, useState} from "react";
import {isAxiosError} from "axios";
import {useMutation} from "@tanstack/react-query";
import {api} from "../../../api/client.ts";
import {type ApiErrorItem, toApiError} from "../../../api/errors.ts";

/** One press of "Save": the same `operation` is the same save, however often it is sent. */
export type Attempt<T> = { operation: string; changes: T };
/** An object: why it was refused; nothing was saved then. */
export type SaveAnswer = "saved" | "unknown" | { errors: readonly Pick<ApiErrorItem, "code" | "field">[] };
/** `"unknown"`: this wasn't answered either. */
export type FoundOut = "saved" | "notSaved" | "unknown";

/** After this long nobody waits any more: a read failed, and of a save nobody knows. */
export const ANSWER_TIMEOUT = {timeout: 10_000};
/** Something between us and the server gave up waiting: the server may have done it. */
const NO_ANSWER = [502, 504];

const wasSaved = async (operation: string) => (await api.get<{ saved: boolean }>(`/saved-changes/${operation}`, ANSWER_TIMEOUT)).data.saved;

/** The answer to a save that failed. An error that is no answer of the server is a fault of ours and goes on. */
const refusalOf = (error: unknown): SaveAnswer => {
    if (!isAxiosError(error)) throw error;
    const answer = toApiError(error);
    if (!answer || NO_ANSWER.includes(answer.status)) return "unknown";
    return {errors: answer.errors.length > 0 ? answer.errors : answer.code ? [{code: answer.code}] : []};
};
const isSame = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other);

type Options<T, R> = {
    /** Sends the changes under the operation's id, by a route whose handler saves through `ISavedChanges`. */
    send: (attempt: Attempt<T>) => Promise<R>;
    /** Keeps what the server answered as what the page shows. */
    keep: (answer: R) => Promise<void> | void;
    /** Reads it, once an unanswered save turned out to be done. */
    read: () => Promise<R>;
};

/**
 * Every page whose "Save" may get no answer. The rule: while a save is unanswered, the page finds out about it (`findOut`) before its next
 * window opens, so that nobody is asked about values from before their own save. The same changes again go under the same id, others under a new one.
 */
export const useSaveOnce = <T, R>({send, keep, read}: Options<T, R>) => {
    const unanswered = useRef<Attempt<T> | null>(null);
    const [isUnanswered, setIsUnanswered] = useState(false);
    // Never kept waiting for the internet: it fails and says so, and nothing is sent later by itself
    const {mutateAsync, isPending: isSaving} = useMutation({mutationFn: send, networkMode: "always"});

    const remember = (attempt: Attempt<T> | null) => {
        unanswered.current = attempt;
        setIsUnanswered(attempt !== null);
    };
    /** For the window that asks. */
    const attemptOf = (changes: T): Attempt<T> => {
        const last = unanswered.current;
        return last && isSame(last.changes, changes) ? last : {operation: crypto.randomUUID(), changes};
    };
    const save = async (attempt: Attempt<T>): Promise<SaveAnswer> => {
        try {
            await keep(await mutateAsync(attempt));
            remember(null);
            return "saved";
        } catch (error) {
            const answer = refusalOf(error);
            remember(answer === "unknown" ? attempt : null);
            return answer;
        }
    };
    /** Was the unanswered save done? `changes`: what it held. `null`: none is unanswered. */
    const findOut = async (): Promise<{ answer: FoundOut; changes: T } | null> => {
        const attempt = unanswered.current;
        if (!attempt) return null;
        const {operation, changes} = attempt;
        try {
            // It may still run: the same changes keep its id
            if (!await wasSaved(operation)) return {answer: "notSaved", changes};
            await keep(await read());
        } catch (error) {
            if (!isAxiosError(error)) throw error;
            return {answer: "unknown", changes};
        }
        remember(null);
        return {answer: "saved", changes};
    };
    /** Nothing is left to save of it. */
    const forget = () => remember(null);
    return {save, isSaving, isUnanswered, attemptOf, findOut, forget};
};
