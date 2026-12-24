const drugs = {
    drugs: {
        title: "Drugs",
        subtitle: "Total drugs: {{count, count}}",
        add: "Add drug",
        new: "New drug",
        edit: "Edit drug",
        details: "Drug details",
        searchPlaceholder: "Search by name, active ingredient or category…",
        name: "Name",
        description: "Description",
        actions: "Actions",
        emptyTitle: "No drugs yet",
        emptyDescription: "Add your first drug to start building prescriptions.",
        noResults: "No drugs match your search.",
        created: "Drug added",
        updated: "Drug updated",
        deleted: "Drug deleted",
        deleteTitle: "Delete drug?",
        deleteMessage: "“\u2068{{name}}\u2069” will be deleted and removed from every protocol. This can't be undone.",
        usedInProtocols: "It is used in these protocols: \u2068{{names}}\u2069",
        // M1.7b: shared catalog fields
        activeIngredients: "Active ingredients",
        category: "Category",
        subCategory: "Subcategory",
        noSubCategory: "No subcategory",
        allCategories: "All categories",
        allSubCategories: "All subcategories",
        // A drug's place, in the UI language (the category alone when it has no subcategory)
        categoryPath: "{{category}} › {{subCategory}}",
        categoryLine: "Category: {{path}}",
        // Own drugs only: a shared drug has no chip (M1.7 review R2)
        chip: {
            own: "Clinic",
        },
        // The drugs page's tree / list toggle (M1.7 review R1)
        view: {
            label: "View",
            tree: "Tree",
            list: "List",
        },
        // The drugs page toggle and its empty states (M1.7c screens; texts fixed in M1.7b)
        source: {
            label: "Drugs to show",
            all: "All",
            shared: "Shared",
            own: "Clinic's own",
        },
        noOwnDrugs: "This clinic has no drugs of its own yet.",
        noFilterResults: "No drugs match the filters.",
        clearFilters: "Clear filters",
        // «معطّل من الإدارة»: a shared drug the platform admin disabled (one chip with this tooltip everywhere)
        withdrawn: {
            chip: "Disabled by admin",
            tooltip: "The platform admin disabled this drug in the shared catalog, so it no longer appears in search. It stays in the protocols that use it.",
            count: "Disabled by admin: {{count, count}}",
        },
    },
    // The drug catalog tree of the prescription page and the protocol editor (M1.7c)
    drugTree: {
        label: "Drug catalog",
        searchPlaceholder: "Search by name, active ingredient or category…",
        // A category's or subcategory's accessible name: its name and its count of matches
        nodeLabel: "{{name}}, {{count, count}}",
        open: "Open “⁨{{name}}⁩”",
        close: "Close “⁨{{name}}⁩”",
    },
};

export default drugs;
