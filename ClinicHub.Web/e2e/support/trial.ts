import {spawnSync} from "node:child_process";
import type {ClinicHandle, Data, PermissionKey, Role} from "./data.ts";
import {DB_PREFIX, runState} from "./run.ts";

/** Runs a statement in the run's own database, for what no endpoint does; its rows, as psql prints them. */
const inDatabase = (sql: string) => {
    const {database} = runState();
    if (!database.startsWith(DB_PREFIX)) throw new Error(`Refusing database "${database}"`);
    const result = spawnSync("docker", ["exec", "drags-postgres", "psql", "-U", "drags", "-d", database, "-Atc", sql], {encoding: "utf8"});
    if (result.status !== 0) throw new Error(`the statement failed: ${result.stderr || result.error?.message}`);
    return result.stdout;
};

/**
 * A trial clinic: an ordinary one, marked in the run's own database before anybody works in it, since no endpoint makes
 * one. The API may have read it already, as an ordinary one: suspending and activating it makes it read it anew. An extra for the
 * tests about trial clinics; every other test works in ordinary clinics. It has the three roles of an ordinary clinic, like one
 * that was there before the five; `trialRole` gives it any other.
 */
export const trialClinic = async (data: Data, options: Parameters<Data["clinic"]>[0] = {}): Promise<ClinicHandle> => {
    const clinic = await data.clinic(options);
    const marked = inDatabase(`UPDATE "Clinics" SET "IsTrial" = true WHERE "Id" = ${Number(clinic.id)} RETURNING "IsTrial"`);
    if (!marked.startsWith("t")) throw new Error(`marking the trial clinic failed: ${marked}`);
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

/** The look a trial clinic chose, instead of the one before; `color` as `#RRGGBB`. In force with the next answer that carries it. */
export const chooseLook = (clinic: ClinicHandle, {theme, color}: { theme: "nasim" | "nabd"; color?: string }) => {
    if (!/^[a-z]+$/.test(theme) || (color && !/^#[0-9A-F]{6}$/.test(color))) throw new Error(`no look: ${theme} ${color}`);
    const values = `'${theme}', ${color ? `'${color}'` : "NULL"}, NULL, now()`;
    inDatabase(`INSERT INTO "ClinicLooks" ("ClinicId", "Theme", "Color", "LogoId", "UpdatedAt", "CreatedAt") VALUES (${Number(clinic.id)}, ${values}, now()) ` +
        `ON CONFLICT ("ClinicId") DO UPDATE SET ("Theme", "Color", "LogoId", "UpdatedAt") = (${values})`);
};
