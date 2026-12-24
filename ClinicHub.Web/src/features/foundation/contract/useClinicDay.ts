import type {Day} from "../../../ui/field/types.ts";

/** `today`: the clinic's day. `now`: the server's time when it answered, ISO UTC. */
export type ClinicDay = { today: Day; now: string };

/** The clinic's day as the server says it, whatever the device's clock. `undefined`: not here yet, or it couldn't be read. */
export const useClinicDay = (): ClinicDay | undefined => undefined;
