import {api} from "../../../api/client.ts";

/** The values, null = missing, with the last number of each (`ClinicProfileDto` of the API). */
export type ClinicProfile = {
    name: string;
    shortName: string | null;
    phone: string | null;
    address: string | null;
    numbers: ProfileNumbers;
};
export type ProfileNumbers = { shortName: number; phone: number; address: number };
export type ProfileField = keyof ProfileNumbers;

/** Only what changed; `seen`: the number that was open. */
export type ProfileChanges = Partial<Record<ProfileField, { value: string; seen: number }>>;

/** After this long nobody waits any more: a read failed, and of a save nobody knows. */
const TIMEOUT = {timeout: 10_000};

export const getClinicProfile = async () => (await api.get<ClinicProfile>("/clinic-profile", TIMEOUT)).data;
/** @param operation The id of the press: the same one again is the same save. */
export const saveClinicProfile = async (operation: string, changes: ProfileChanges) =>
    (await api.put<ClinicProfile>("/clinic-profile", {operation, ...changes}, TIMEOUT)).data;
export const wasSaved = async (operation: string) => (await api.get<{ saved: boolean }>(`/saved-changes/${operation}`, TIMEOUT)).data.saved;
