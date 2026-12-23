import {spawnSync} from "node:child_process";
import type {ClinicHandle, Data} from "./data.ts";
import {DB_PREFIX, runState} from "./run.ts";

/**
 * A trial clinic: an ordinary one, marked in the run's own database before anybody works in it, since no endpoint makes
 * one. An extra for the tests about trial clinics; every other test works in ordinary clinics.
 */
export const trialClinic = async (data: Data, options: Parameters<Data["clinic"]>[0] = {}): Promise<ClinicHandle> => {
    const clinic = await data.clinic(options);
    const {database} = runState();
    if (!database.startsWith(DB_PREFIX)) throw new Error(`Refusing database "${database}"`);
    const result = spawnSync("docker", ["exec", "drags-postgres", "psql", "-U", "drags", "-d", database, "-Atc",
        `UPDATE "Clinics" SET "IsTrial" = true WHERE "Id" = ${Number(clinic.id)} RETURNING "IsTrial"`], {encoding: "utf8"});
    if (result.status !== 0 || !result.stdout.startsWith("t")) throw new Error(`marking the trial clinic failed: ${result.stderr || result.stdout || result.error?.message}`);
    return clinic;
};
