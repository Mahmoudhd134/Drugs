import {useQuery} from "@tanstack/react-query";
import {api} from "../../../api/client.ts";
import type {Day} from "../../../ui/field/types.ts";

/** `today`: the clinic's day. `now`: the server's time when it answered, ISO UTC. */
export type ClinicDay = { today: Day; now: string };

/** A screen left open into the next day learns of it this soon. */
const ASKED_EVERY = 5 * 60 * 1000;

/** The clinic's day as the server says it, whatever the device's clock. `undefined`: not here yet, or it couldn't be read. */
export const useClinicDay = (): ClinicDay | undefined => useQuery({
    queryKey: ["clinic-day"],
    queryFn: async ({signal}) => (await api.get<ClinicDay>("/clinic-day", {signal})).data,
    refetchInterval: ASKED_EVERY,
    refetchOnWindowFocus: true,
}).data;
