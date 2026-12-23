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
    },
    /** Resource names, to group permissions (role editor) */
    permissionResources: {
        drugs: "Drugs",
        protocols: "Protocols",
        prescriptions: "Prescription",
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
        },
    },
};

export default access;
