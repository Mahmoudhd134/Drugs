/** The patients module's permissions: mirrors Permissions.Patients.cs. */
export const PATIENTS_PERMISSIONS = {
    patients: {
        list: "patients.list",
        edit: "patients.edit",
        merge: "patients.merge",
        import: "patients.import",
        consent: "patients.consent",
    },
    files: {
        upload: "files.upload",
        read: "files.read",
    },
} as const;
