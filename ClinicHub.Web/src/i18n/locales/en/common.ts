const common = {
    app: {
        name: "Clinic Drugs",
    },
    nav: {
        prescription: "Prescription",
        protocols: "Protocols",
        drugs: "Drugs",
        openMenu: "Open menu",
        language: "Language",
        home: "Go to the prescription page",
        main: "Main menu",
    },
    common: {
        save: "Save",
        saving: "Saving…",
        cancel: "Cancel",
        delete: "Delete",
        edit: "Edit",
        close: "Close",
        back: "Back",
        clear: "Clear",
        undo: "Undo",
        retry: "Retry",
        loadMore: "Load more",
        copy: "Copy",
        copied: "Copied to clipboard",
        loadFailed: "Couldn't load data.",
        results: "Results: {{count, count}}",
        searchResults: "Search results",
        dragToReorder: "Drag to reorder",
        remove: "Remove",
        added: "Added",
        loading: "Loading…",
        // A page that couldn't be opened (server unreachable, or a new version of the app)
        pageFailed: "Couldn't load this page.",
        pageFailedHint: "Check your connection, then reload the page.",
        reload: "Reload",
        // Between the items of a list in a sentence ("Drugs, Protocols")
        listSeparator: ", ",
        // A name inside a sentence (bidi isolated), e.g. in a list of clinics
        quotedName: "“\u2068{{name}}\u2069”",
        // Table pagination
        rowsPerPage: "Rows per page",
        displayedRows: "{{from}}–{{to}} of {{count}}",
        // Pagination buttons (screen readers)
        pagination: {
            first: "Go to first page",
            last: "Go to last page",
            next: "Go to next page",
            previous: "Go to previous page",
            page: "Page {{page}}",
            goToPage: "Go to page {{page}}",
            morePages: "More pages",
        },
    },
};

export default common;
