/** The visits module's permissions: mirrors Permissions.Visits.cs. */
export const VISITS_PERMISSIONS = {
    visits: {
        prepare: "visits.prepare",
        read: "visits.read",
        write: "visits.write",
        allDoctors: "visits.allDoctors",
        correct: "visits.correct",
        addDiagnoses: "visits.addDiagnoses",
        approveForms: "visits.approveForms",
        chooseForm: "visits.chooseForm",
    },
} as const;
