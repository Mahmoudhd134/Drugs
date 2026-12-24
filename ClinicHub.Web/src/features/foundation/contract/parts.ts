/**
 * The pieces of a clinic's screens, in the order they are shown: mirrors `Part` (ClinicHub.Application,
 * Common/Access/Part.cs). Their names are `parts.<part>` in the locales. A module hangs its screen on one and never adds one.
 */
export const MENU_PARTS = ["dayList", "patients", "cash", "clinicToday", "setup"] as const;

export const SETUP_LINES = [
    "staff", "doctorsHours", "services", "forms", "clinicProfile", "printouts", "drugsProtocolsDiagnoses",
] as const;

/** Behind "More options" */
export const MORE_SETUP_LINES = [
    "paymentRules", "messagesAndBookingPage", "branchesAndShares", "clinicLook", "patientImport", "dataDownload",
    "changeHistory", "moreFeatures",
] as const;

export type MenuPart = (typeof MENU_PARTS)[number];
export type SetupLine = (typeof SETUP_LINES)[number] | (typeof MORE_SETUP_LINES)[number];
export type Part = MenuPart | SetupLine;
