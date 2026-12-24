const printTemplates = {
    // The print template designer (design prescription-templates; contract § 3)
    printTemplates: {
        /** Printing from the prescription page (design § 4) */
        print: {
            title: "Print the prescription",
            hint: "Print at 100%, without \"Fit to page\".",
            gone: "This clinic no longer has a print template.",
        },
        desktopOnly: "Open this page on a computer.",
        empty: "This clinic has no print template.",
        create: "Create template",
        saved: "Template saved",
        deleted: "Template deleted",
        deleteConfirm: "Delete the print template? The Print button will disappear from this clinic, and this can't be undone.",
        unsavedMessage: "You have unsaved changes. Do you want to leave?",
        leave: "Leave",
        numberRequired: "Enter a number.",
        /** Step 4: the printer's correction */
        calibration: {
            title: "Printer correction",
            x: "X: + moves right (mm)",
            y: "Y: + moves down (mm)",
            helper: "For example: if the print landed 2 mm too low, type Y = −2.",
            cutWarning: "With this correction, one or more items leave the sheet and their text may be cut.",
        },
        /** Step 4: the test page */
        testPrint: {
            button: "Test print",
            hint: "Print at 100%, without \"Fit to page\".",
        },
        /** Step 4: the picture of the clinic's paper */
        paper: {
            title: "Paper image",
            rules: "{{types}}, up to {{size}}. One image per clinic.",
            show: "Show the image",
            opacity: "Image opacity",
            loadFailed: "Couldn't show the paper image.",
        },
        kinds: {
            prescriptionText: "Prescription text",
            manualInput: "Manual input",
            staticText: "Static text",
            internalData: "Internal data",
            expression: "JavaScript expression",
        },
        functions: {
            fullDate: "Full date",
            time: "Time",
            dayOfWeek: "Day of week",
            dayOfMonth: "Day of month",
            isoDateTime: "ISO date and time",
            pageNumber: "Page number",
        },
        panel: {
            label: "Add to the sheet",
            manual: "Manual",
            functions: "Functions",
            static: "Static",
            later: "Later",
            internalDataHint: "Comes after patient files are added.",
            expressionHint: "The last to be added.",
        },
        sheet: {
            label: "Sheet preview",
            sampleText: "The prescription text appears here",
        },
        page: {
            title: "Sheet",
            size: "Paper size",
            sizes: {
                A5: "A5",
                A4: "A4",
                custom: "Custom",
            },
            width: "Sheet width (mm)",
            height: "Sheet height (mm)",
        },
        config: {
            label: "Settings",
            itemSection: "Item",
            sectionError: "Has an error",
            noSelection: "Select an item on the sheet to see its settings.",
            type: "Type",
            name: "Name",
            functionNameHint: "Shows in the designer only; it doesn't print.",
            text: "Text",
            x: "X: from the left (mm)",
            y: "Y: from the top (mm)",
            width: "Width (mm)",
            height: "Height (mm)",
            fontSize: "Font size (pt)",
            align: "Alignment",
            alignRight: "Right",
            alignCenter: "Center",
            alignLeft: "Left",
            remove: "Remove item",
        },
        toolbar: {
            undo: "Undo",
            redo: "Redo",
            zoomOut: "Zoom out",
            zoomIn: "Zoom in",
            fit: "Fit",
        },
    },
};

export default printTemplates;
