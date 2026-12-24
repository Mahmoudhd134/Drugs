/** The page of the clinic's details, and what they say on the setup page. */
const clinicProfile = {
    clinicProfile: {
        fullName: "Clinic name",
        shortName: "Short name",
        shortNameHelp: "Shown on the patient's phone. Don't include the specialty.",
        phone: "Clinic phone",
        address: "Address",
        whereShown: "Shown in messages. The platform team changes printed paper.",
        save: "Save",
        saved: "The clinic's details are saved.",
        changed: "The clinic's details changed",
        noValue: "Nothing",
        confirm: {
            title: "Change the clinic's details?",
            effect: "Appears in every message opened from now on. Sent messages don't change.",
            act: "Change the clinic's details",
        },
        notAllowed: "Nothing was saved: you no longer have permission to change the clinic's details. What you wrote is still here.",
        leave: {
            title: "Leave without saving?",
            text: "What you wrote isn't saved.",
            act: "Leave without saving",
        },
        line: {
            state: "Short name, phone and address",
            shortNameMissing: "The short name is missing. Without it, no messages go to patients.",
            phoneMissing: "The clinic's phone number is missing",
            bothMissing: "The short name is missing. Without it, no messages go to patients. The clinic's phone number is missing",
            add: "Add it",
        },
    },
};

export default clinicProfile;
