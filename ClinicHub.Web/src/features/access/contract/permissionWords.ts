import {type Permission, PERMISSIONS} from "../permissions.ts";

/**
 * The permissions as a trial clinic reads them: a written copy of `PermissionWords` (ClinicHub.Application,
 * Features/Access/Roles/PermissionWords.cs), with its words, groups, order and keys.
 */
export const PERMISSION_GROUPS = ["patients", "visit", "files", "prescriptionsAndPrintouts", "bookingAndQueue", "clinic"] as const;

/** After the six: the sold features that have permissions, each a group under its own name (`features.<group>`). */
export const SOLD_GROUPS = ["staffAndPermissions"] as const;

export type SoldGroup = (typeof SOLD_GROUPS)[number];
export type PermissionGroup = (typeof PERMISSION_GROUPS)[number] | SoldGroup;
export type PermissionWord = { name: string; group: PermissionGroup; keys: readonly Permission[] };

export const PERMISSION_WORDS: readonly PermissionWord[] = [
    {name: "seesPatients", group: "patients", keys: [PERMISSIONS.patients.list]},
    {name: "editsPatients", group: "patients", keys: [PERMISSIONS.patients.edit]},
    {name: "mergesPatients", group: "patients", keys: [PERMISSIONS.patients.merge]},
    {name: "importsPatients", group: "patients", keys: [PERMISSIONS.patients.import]},
    {name: "recordsConsent", group: "patients", keys: [PERMISSIONS.patients.consent]},
    {name: "preparesPatient", group: "visit", keys: [PERMISSIONS.visits.prepare]},
    {name: "readsVisit", group: "visit", keys: [PERMISSIONS.visits.read]},
    {name: "writesVisit", group: "visit", keys: [PERMISSIONS.visits.write]},
    {name: "allDoctorsVisits", group: "visit", keys: [PERMISSIONS.visits.allDoctors]},
    {name: "correctsVisit", group: "visit", keys: [PERMISSIONS.visits.correct]},
    {name: "addsDiagnoses", group: "visit", keys: [PERMISSIONS.visits.addDiagnoses]},
    {name: "approvesForms", group: "visit", keys: [PERMISSIONS.visits.approveForms]},
    {name: "choosesForm", group: "visit", keys: [PERMISSIONS.visits.chooseForm]},
    {name: "uploadsFiles", group: "files", keys: [PERMISSIONS.files.upload]},
    {name: "seesFiles", group: "files", keys: [PERMISSIONS.files.read]},
    {name: "writesPrescriptions", group: "prescriptionsAndPrintouts", keys: [PERMISSIONS.prescriptions.create]},
    {name: "reprintsPrescriptions", group: "prescriptionsAndPrintouts", keys: [PERMISSIONS.prescriptions.reprint]},
    {name: "writesOtherPapers", group: "prescriptionsAndPrintouts", keys: [PERMISSIONS.prescriptions.otherPapers]},
    {
        name: "managesDrugs", group: "prescriptionsAndPrintouts",
        keys: [PERMISSIONS.drugs.list, PERMISSIONS.drugs.details, PERMISSIONS.drugs.create, PERMISSIONS.drugs.update, PERMISSIONS.drugs.delete],
    },
    {
        name: "managesProtocols", group: "prescriptionsAndPrintouts",
        keys: [PERMISSIONS.protocols.list, PERMISSIONS.protocols.details, PERMISSIONS.protocols.create, PERMISSIONS.protocols.update, PERMISSIONS.protocols.delete],
    },
    {name: "seesDayList", group: "bookingAndQueue", keys: [PERMISSIONS.bookings.dayList]},
    {name: "books", group: "bookingAndQueue", keys: [PERMISSIONS.bookings.edit]},
    {name: "movesQueue", group: "bookingAndQueue", keys: [PERMISSIONS.bookings.queue]},
    {name: "changesOrder", group: "bookingAndQueue", keys: [PERMISSIONS.bookings.order]},
    {name: "recordsDoctorDelay", group: "bookingAndQueue", keys: [PERMISSIONS.bookings.doctorDelay]},
    {name: "entersMissed", group: "bookingAndQueue", keys: [PERMISSIONS.bookings.enterMissed]},
    {name: "goesPastFollowUp", group: "bookingAndQueue", keys: [PERMISSIONS.bookings.pastFollowUp]},
    {name: "setsDoctorsHours", group: "bookingAndQueue", keys: [PERMISSIONS.bookings.doctorsHours]},
    {name: "editsServicePrices", group: "clinic", keys: [PERMISSIONS.clinic.servicePrices]},
    {name: "editsClinicDetails", group: "clinic", keys: [PERMISSIONS.clinic.details]},
    {name: "stopsStaffAccess", group: "clinic", keys: [PERMISSIONS.clinic.staffAccess]},
    {name: "seesAccessHistory", group: "clinic", keys: [PERMISSIONS.clinic.accessHistory]},
    {name: "downloadsData", group: "clinic", keys: [PERMISSIONS.clinic.downloadData]},
    {name: "seesDayNumbers", group: "clinic", keys: [PERMISSIONS.clinic.dayNumbers]},
    {name: "sendsRequests", group: "clinic", keys: [PERMISSIONS.clinic.sendRequests]},
    {name: "addsStaff", group: "staffAndPermissions", keys: [PERMISSIONS.staff.add]},
    {name: "changesStaffJob", group: "staffAndPermissions", keys: [PERMISSIONS.staff.changeJob]},
    {name: "editsJobs", group: "staffAndPermissions", keys: [PERMISSIONS.staff.editJobs]},
];

const OLDER_WORDS: readonly string[] = ["managesDrugs", "managesProtocols", "writesPrescriptions"];
/** Its text: the three older words have their own, every other one is said by its one key. */
export const wordTextKey = ({name, keys}: { name: string; keys: readonly string[] }) =>
    OLDER_WORDS.includes(name) ? `permissionWords.${name}` : `permissions.${keys[0]}`;

/** The text of a group's name: a sold feature's is the feature's own. */
export const groupTextKey = (group: PermissionGroup) =>
    SOLD_GROUPS.some(sold => sold === group) ? `features.${group}` : `permissionGroups.${group}`;

/** What a key needs, directly: a written copy of `[Requires]` (Common/Access/Permissions.<Module>.cs), since `GET /permissions` has the older keys only. */
export const PERMISSION_NEEDS: Partial<Record<Permission, readonly Permission[]>> = {
    "bookings.edit": [PERMISSIONS.bookings.dayList],
    "bookings.queue": [PERMISSIONS.bookings.dayList],
    "bookings.order": [PERMISSIONS.bookings.dayList],
    "bookings.doctorDelay": [PERMISSIONS.bookings.dayList],
    "bookings.enterMissed": [PERMISSIONS.bookings.dayList],
    "bookings.pastFollowUp": [PERMISSIONS.bookings.dayList],
    "drugs.details": [PERMISSIONS.drugs.list],
    "drugs.create": [PERMISSIONS.drugs.list],
    "drugs.update": [PERMISSIONS.drugs.details],
    "drugs.delete": [PERMISSIONS.drugs.details],
    "protocols.details": [PERMISSIONS.protocols.list],
    "protocols.create": [PERMISSIONS.protocols.list, PERMISSIONS.drugs.list],
    "protocols.update": [PERMISSIONS.protocols.details, PERMISSIONS.drugs.list],
    "protocols.delete": [PERMISSIONS.protocols.list],
    "patients.edit": [PERMISSIONS.patients.list],
    "patients.merge": [PERMISSIONS.patients.list],
    "patients.import": [PERMISSIONS.patients.list],
    "patients.consent": [PERMISSIONS.patients.list],
    "prescriptions.create": [PERMISSIONS.drugs.list],
    "visits.write": [PERMISSIONS.visits.read],
    "visits.correct": [PERMISSIONS.visits.read],
};
