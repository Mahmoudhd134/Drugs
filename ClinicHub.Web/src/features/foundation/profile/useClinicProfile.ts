import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {isAxiosError} from "axios";
import {toApiError} from "../../../api/errors.ts";
import type {Done} from "../../../ui/types.ts";
import {type ClinicProfile, getClinicProfile, type ProfileChanges, saveClinicProfile, wasSaved} from "./api.ts";

/** One press of "Save": the same id is the same save, however often it is sent. */
export type Attempt = { operation: string; changes: ProfileChanges; before: ClinicProfile };
/** `codes`: why it was refused; nothing was saved then. */
export type SaveAnswer = "saved" | "unknown" | { codes: readonly string[] };

const KEY = ["clinic-profile"];
/** Something between us and the server gave up waiting: the server may have done it. */
const NO_ANSWER = [502, 504];

/** The answer to a save that failed. An error that is no answer of the server is a fault of ours and goes on. */
const refusalOf = (error: unknown): SaveAnswer => {
    if (!isAxiosError(error)) throw error;
    const answer = toApiError(error);
    if (!answer || NO_ANSWER.includes(answer.status)) return "unknown";
    return {codes: answer.errors.length > 0 ? answer.errors.map(({code}) => code) : answer.code ? [answer.code] : []};
};

/** The clinic's details: read when the page opens, saved, and asked whether a save without an answer was done. */
export const useClinicProfile = () => {
    const client = useQueryClient();
    // Never kept waiting for the internet: it fails and says so, and nothing is sent later by itself
    const {data: profile, isError, refetch} = useQuery({queryKey: KEY, queryFn: getClinicProfile, staleTime: 0, retry: false, networkMode: "always"});
    const {mutateAsync, isPending: isSaving} = useMutation({
        mutationFn: ({operation, changes}: Attempt) => saveClinicProfile(operation, changes),
        networkMode: "always",
    });

    const keep = async (fresh: ClinicProfile) => {
        // An older answer on its way doesn't come after it
        await client.cancelQueries({queryKey: KEY});
        client.setQueryData(KEY, fresh);
    };
    const askAgain = async (): Promise<Done> => (await refetch()).isError ? "notDone" : undefined;
    const save = async (attempt: Attempt): Promise<SaveAnswer> => {
        try {
            await keep(await mutateAsync(attempt));
            return "saved";
        } catch (error) {
            const answer = refusalOf(error);
            // Theirs is shown as what the value is now; what was typed here stays
            if (typeof answer === "object" && answer.codes.includes("changedByOther")) void refetch();
            return answer;
        }
    };
    /** `"unknown"`: this wasn't answered either. */
    const check = async ({operation}: Attempt): Promise<"saved" | "notSaved" | "unknown"> => {
        try {
            if (!await wasSaved(operation)) return "notSaved";
            await keep(await getClinicProfile());
            return "saved";
        } catch (error) {
            if (!isAxiosError(error)) throw error;
            return "unknown";
        }
    };
    return {profile, failed: isError && !profile, askAgain, save, isSaving, check};
};
