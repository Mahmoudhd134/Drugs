/** The catalog module's permissions: mirrors Permissions.Catalog.cs. */
export const CATALOG_PERMISSIONS = {
    drugs: {
        list: "drugs.list",
        details: "drugs.details",
        create: "drugs.create",
        update: "drugs.update",
        delete: "drugs.delete",
    },
    protocols: {
        list: "protocols.list",
        details: "protocols.details",
        create: "protocols.create",
        update: "protocols.update",
        delete: "protocols.delete",
    },
} as const;
