/** The clinic's own permissions: mirrors Permissions.Clinic.cs. */
export const CLINIC_PERMISSIONS = {
    clinic: {
        servicePrices: "clinic.servicePrices",
        details: "clinic.details",
        staffAccess: "clinic.staffAccess",
        accessHistory: "clinic.accessHistory",
        downloadData: "clinic.downloadData",
        dayNumbers: "clinic.dayNumbers",
        sendRequests: "clinic.sendRequests",
    },
} as const;
