import {useState} from "react";
import type {UseQueryResult} from "@tanstack/react-query";
import type {Done} from "../ui/types.ts";

type Loaded<T> = {
    /** `undefined`: not here yet, or it failed. */
    data: T | undefined;
    /** Nothing to show and the last try failed. It stays while "try again" runs, so that the error block keeps its button and the focus. */
    failed: boolean;
    /** For the error block's "try again". */
    askAgain: () => Promise<Done>;
};

/**
 * What a page that is read once draws: its `data`, else the ErrorBlock when `failed`, else a Placeholder. One rule for every page: a query without data
 * says that it waits again as soon as it is asked again, which would take the error away under the finger (docs/design/ui-parts.md "Error block").
 */
export const useLoaded = <T>({data, isError, isFetching, errorUpdateCount, refetch}: UseQueryResult<T>): Loaded<T> => {
    // A page that is opened anew begins with its placeholder, though the last one that showed this failed
    const [failuresBefore] = useState(isError ? errorUpdateCount - 1 : errorUpdateCount);
    return {
        data,
        failed: data === undefined && (isError || isFetching && errorUpdateCount > failuresBefore),
        askAgain: async () => (await refetch()).isError ? "notDone" : undefined,
    };
};
