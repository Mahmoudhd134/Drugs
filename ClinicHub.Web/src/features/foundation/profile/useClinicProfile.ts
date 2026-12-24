import {useQuery, useQueryClient} from "@tanstack/react-query";
import {useLoaded} from "../../../hooks/useLoaded.ts";
import {type Attempt, useSaveOnce} from "../contract/useSaveOnce.ts";
import {type ClinicProfile, getClinicProfile, type ProfileChanges, saveClinicProfile} from "./api.ts";

const KEY = ["clinic-profile"];

/** The clinic's details: read when the page opens, and saved. */
export const useClinicProfile = () => {
    const client = useQueryClient();
    // Never kept waiting for the internet: it fails and says so
    const query = useQuery({queryKey: KEY, queryFn: getClinicProfile, staleTime: 0, retry: false, networkMode: "always"});
    const {data: profile, failed, askAgain} = useLoaded(query);

    const keep = async (fresh: ClinicProfile) => {
        // An older answer on its way doesn't come after it
        await client.cancelQueries({queryKey: KEY});
        client.setQueryData(KEY, fresh);
    };
    const once = useSaveOnce<ProfileChanges, ClinicProfile>({
        send: ({operation, changes}) => saveClinicProfile(operation, changes),
        keep,
        read: getClinicProfile,
    });
    const save = async (attempt: Attempt<ProfileChanges>) => {
        const answer = await once.save(attempt);
        // Theirs is shown as what the value is now; what was typed here stays
        if (typeof answer === "object" && answer.errors.some(({code}) => code === "changedByOther")) void query.refetch();
        return answer;
    };
    return {profile, failed, askAgain, saving: {...once, save, latest: () => client.getQueryData<ClinicProfile>(KEY)}};
};
