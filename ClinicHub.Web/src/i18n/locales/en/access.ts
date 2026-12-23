const access = {
    access: {
        noPermissionTitle: "No permission",
        noPermissionDescription: "You don't have permission to open this page. Ask the clinic owner if you need it.",
        noPermissionTooltip: "You don't have permission",
        goHome: "Go to the start page",
        nothingToPick: "You don't have permission to search drugs or protocols.",
    },
    /** Module names, the role editor's sections (`module` of GET /permissions) */
    permissionModules: {
        catalog: "Drugs and protocols",
        prescription: "Prescription",
        patients: "Patients and files",
        visits: "Visit",
        booking: "Booking and queue",
        clinic: "Clinic",
    },
    /** Resource names, to group permissions (role editor) */
    permissionResources: {
        drugs: "Drugs",
        protocols: "Protocols",
        prescriptions: "Prescription",
        patients: "Patients",
        visits: "Visits",
        files: "Files",
        bookings: "Bookings",
        clinic: "Clinic",
    },
    /** One label per permission key (keep in sync with features/access/permissions.ts) */
    permissions: {
        drugs: {
            list: "See the drug list and search it",
            details: "Open a drug",
            create: "Add drugs",
            update: "Edit drugs",
            delete: "Delete drugs",
        },
        protocols: {
            list: "See the protocol list and search it",
            details: "Open a protocol",
            create: "Add protocols",
            update: "Edit protocols",
            delete: "Delete protocols",
        },
        prescriptions: {
            create: "Write prescriptions",
            reprint: "See a prescription and print it again",
            otherPapers: "Write lab requests, reports, sick leaves and referrals",
        },
        patients: {
            list: "See the patients list and their basic details",
            edit: "Add a patient and edit their details",
            merge: "Merge two files of one patient",
            import: "Import patients from a file",
            consent: "Record the patient's consent and requests",
        },
        visits: {
            prepare: "Prepare the patient before the doctor",
            read: "Read the visit and diagnosis",
            write: "Write the visit",
            allDoctors: "Includes every doctor's visits (without it: only their own)",
            correct: "Correct a finished visit and move it to another file",
            addDiagnoses: "Add the clinic's diagnoses",
            approveForms: "Approve what a form says",
            chooseForm: "Choose a visit type's form from the published forms",
        },
        files: {
            upload: "Upload a file or a result",
            read: "See the patient's files and results",
        },
        bookings: {
            dayList: "See today's list",
            edit: "Book, move and cancel",
            queue: "Record arrivals and move the queue",
            order: "Change the order and let an urgent patient in",
            doctorDelay: "Record that the doctor is late or can't come",
            enterMissed: "Enter what was missed after an outage",
            pastFollowUp: "Go past the follow-up period, with a reason",
            doctorsHours: "Set the doctors' hours and days off",
        },
        clinic: {
            servicePrices: "Change a service's price, length and follow-up period, and stop it",
            details: "Choose how the clinic works and edit its details",
            staffAccess: "Stop or replace a staff member, or change their number",
            accessHistory: "See the access history",
            downloadData: "Download the clinic's data",
            dayNumbers: "See the day's numbers",
            sendRequests: "Send a request to the platform team",
        },
    },
    /** The clinic's words that stand for several older permissions, or for an older one (`PermissionWords` of the API) */
    permissionWords: {
        managesDrugs: "Manage the clinic's drugs, and the “Official register only” and “Dispensing limit” marks",
        managesProtocols: "Manage protocols",
        writesPrescriptions: "Write and print prescriptions",
    },
    /** Their groups, in order (`PermissionGroup`) */
    permissionGroups: {
        patients: "Patients",
        visit: "Visit",
        files: "Files",
        prescriptionsAndPrintouts: "Prescription and printouts",
        bookingAndQueue: "Booking and queue",
        clinic: "Clinic",
    },
};

export default access;
