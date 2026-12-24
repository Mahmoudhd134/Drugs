const roles = {
    // A clinic's roles and staff (reusable components; the platform admin's clinic page shows them today)
    roles: {
        title: "Roles",
        subtitle: "What each role lets its staff do. Someone with several roles gets all of their permissions.",
        add: "New role",
        name: "Role",
        staff: "Staff",
        actions: "Actions",
        locked: "Locked",
        // How the Owner role is shown (its stored name stays "Owner"; other role names are clinic data)
        ownerName: "Owner",
        ownerSummary: "Every permission, always. This role can't be changed or deleted.",
        allPermissions: "All permissions",
        noPermissions: "No permissions",
        // "5 permissions: Drugs, Protocols"
        permissionSummary_zero: "{{count}} permissions: {{resources}}",
        permissionSummary_one: "{{count}} permission: {{resources}}",
        permissionSummary_two: "{{count}} permissions: {{resources}}",
        permissionSummary_few: "{{count}} permissions: {{resources}}",
        permissionSummary_many: "{{count}} permissions: {{resources}}",
        permissionSummary_other: "{{count}} permissions: {{resources}}",
        // A trial clinic's role that holds none of the clinic's permissions whole
        onlyParts: "No permission in full, only a part: {{resources}}",
        edit: "Edit role",
        editNamed: "Edit “⁨{{name}}⁩”",
        delete: "Delete role",
        deleteNamed: "Delete “⁨{{name}}⁩”",
        deleteTitle: "Delete the role “⁨{{name}}⁩”?",
        deleteMessage: "This can't be undone. A role held by staff members can't be deleted: take it away from them first.",
        // Tooltip of the Delete button of a role held by someone (it can't be deleted)
        deleteHeld_zero: "Held by {{count}} staff members. Take it away from them first.",
        deleteHeld_one: "Held by {{count}} staff member. Take it away from them first.",
        deleteHeld_two: "Held by {{count}} staff members. Take it away from them first.",
        deleteHeld_few: "Held by {{count}} staff members. Take it away from them first.",
        deleteHeld_many: "Held by {{count}} staff members. Take it away from them first.",
        deleteHeld_other: "Held by {{count}} staff members. Take it away from them first.",
        deleted: "Role “⁨{{name}}⁩” deleted",
        created: "Role “⁨{{name}}⁩” created",
        updated: "Role “⁨{{name}}⁩” saved",
        editor: {
            newTitle: "New role",
            editTitle: "Edit the role “⁨{{name}}⁩”",
            name: "Role name",
            permissions: "Permissions",
            permissionsHint: "Ticking a permission also ticks the ones it needs.",
            picked: "Selected: {{selected}} of {{total}}.",
            // Under a locked box: the ticked permissions that need it
            requiredBy: "Needed by: {{names}}",
            // A trial clinic's editor: under a half-ticked box, and the heading of what has no group
            partOfIt: "The role has a part of this. Tick it to give all of it.",
            // Under an empty box: the role has only what other ticked words need of it
            partNeededBy: "A part of this is needed by: \u2068{{names}}\u2069. Tick it to give all of it.",
            otherPermissions: "Other permissions",
        },
    },
};

export default roles;
