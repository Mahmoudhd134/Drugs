import {spawnSync} from "node:child_process";
import type {ClinicHandle, Data, PermissionKey, Role} from "./data.ts";
import {DB_PREFIX, runState} from "./run.ts";

/**
 * A trial clinic: an ordinary one, marked in the run's own database before anybody works in it, since no endpoint makes
 * one. The API may have read it already, as an ordinary one: suspending and activating it makes it read it anew. An extra for the
 * tests about trial clinics; every other test works in ordinary clinics. It has the three roles of an ordinary clinic, like one
 * that was there before the five; `trialRole` gives it any other.
 */
export const trialClinic = async (data: Data, options: Parameters<Data["clinic"]>[0] = {}): Promise<ClinicHandle> => {
    const clinic = await data.clinic(options);
    const {database} = runState();
    if (!database.startsWith(DB_PREFIX)) throw new Error(`Refusing database "${database}"`);
    const result = spawnSync("docker", ["exec", "drags-postgres", "psql", "-U", "drags", "-d", database, "-Atc",
        `UPDATE "Clinics" SET "IsTrial" = true WHERE "Id" = ${Number(clinic.id)} RETURNING "IsTrial"`], {encoding: "utf8"});
    if (result.status !== 0 || !result.stdout.startsWith("t")) throw new Error(`marking the trial clinic failed: ${result.stderr || result.stdout || result.error?.message}`);
    await data.suspend(clinic);
    await data.activate(clinic);
    return clinic;
};

/** What the ready roles of a new trial clinic hold (tests/fixtures/permissions.json): none of today's pages. */
export const TRIAL_ROLES = {
    Assistant: ["visits.prepare", "files.upload", "prescriptions.reprint", "bookings.dayList", "bookings.queue"],
    Secretary: [
        "patients.list", "patients.edit", "patients.consent", "files.upload", "bookings.dayList", "bookings.edit", "bookings.queue",
        "bookings.order", "bookings.doctorDelay", "bookings.enterMissed",
    ],
} as const;

/** A role of a trial clinic, which may hold the newer permissions too. */
export const trialRole = (data: Data, clinic: ClinicHandle, permissions: readonly string[], name: string): Promise<Role> =>
    data.role(clinic, permissions as readonly PermissionKey[], name);
