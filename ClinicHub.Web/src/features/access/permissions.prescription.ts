/** The prescription module's permissions: mirrors Permissions.Prescription.cs. */
export const PRESCRIPTION_PERMISSIONS = {
    prescriptions: {
        create: "prescriptions.create",
        reprint: "prescriptions.reprint",
        otherPapers: "prescriptions.otherPapers",
    },
} as const;
