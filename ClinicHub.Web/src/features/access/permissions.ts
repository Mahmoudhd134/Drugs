import {BOOKING_PERMISSIONS} from "./permissions.booking.ts";
import {CATALOG_PERMISSIONS} from "./permissions.catalog.ts";
import {CLINIC_PERMISSIONS} from "./permissions.clinic.ts";
import {PATIENTS_PERMISSIONS} from "./permissions.patients.ts";
import {PRESCRIPTION_PERMISSIONS} from "./permissions.prescription.ts";
import {STAFF_PERMISSIONS} from "./permissions.staff.ts";
import {VISITS_PERMISSIONS} from "./permissions.visits.ts";

/**
 * Every permission, one per action (`resource.action`), in one file per module (`permissions.<module>.ts`) joined here.
 * Mirrors the backend catalog: keep in sync with the `Permissions` class (ClinicHub.Application,
 * Common/Access/Permissions.<Module>.cs). Labels: `permissions.<key>` in the locales.
 */
export const PERMISSIONS = {
    ...CATALOG_PERMISSIONS,
    ...PRESCRIPTION_PERMISSIONS,
    ...PATIENTS_PERMISSIONS,
    ...VISITS_PERMISSIONS,
    ...BOOKING_PERMISSIONS,
    ...CLINIC_PERMISSIONS,
    ...STAFF_PERMISSIONS,
} as const;

type Resources = typeof PERMISSIONS;
/** Any permission key, e.g. "drugs.create". */
export type Permission = { [R in keyof Resources]: Resources[R][keyof Resources[R]] }[keyof Resources];

/**
 * Which permissions something needs; every given condition must hold (none given = allowed).
 * Shared by `<Can>`, `withPermission` components and `<RequirePermission>`.
 */
export type PermissionRule = {
    permission?: Permission;
    /** At least one of these */
    anyOf?: readonly Permission[];
    /** All of these */
    allOf?: readonly Permission[];
};
