const auth = {
    auth: {
        loginTitle: "Log in",
        loginSubtitle: "Enter your mobile number to get a one-time code.",
        phone: "Mobile number",
        phoneHint: "For example 01001234567",
        sendCode: "Send code",
        sending: "Sending…",
        codeTitle: "Enter the code",
        codeSentTo: "One-time code for",
        code: "Code",
        verify: "Log in",
        verifying: "Checking…",
        resend: "Send a new code",
        resendIn: "New code in: {{count}} s",
        changePhone: "Change number",
        displayModeBanner: "OTP display mode: codes are shown here instead of being sent by SMS (development only).",
        devCode: "Your code:",
        selectTitle: "Choose a clinic",
        selectSubtitle: "Pick where you want to work now.",
        noContexts: "No clinic is available for your number.",
        current: "Current",
        platform: "Platform admin",
        platformHint: "Clinics and settings of the whole platform",
        template: "Template clinic",
        templateHint: "Default drugs and protocols for new clinics",
        templateBanner: "You are editing the template clinic. Changes are copied to clinics created later, not to existing ones.",
        account: "Account",
        switchContext: "Switch clinic",
        logout: "Log out",
        // A clinic the user was working in can't be entered any more (deactivated, removed, clinic suspended)
        clinicLostChoose: "You no longer have access to “\u2068{{from}}\u2069”. Choose where to continue.",
        // A stale tab's clinic switch found another user signed in (from another tab): this tab follows that session
        otherUserSignedIn: "Another user signed in from another tab. This tab now uses that account.",
        clinicLostMoved: "You no longer have access to “\u2068{{from}}\u2069”. You are now in “\u2068{{to}}\u2069”.",
        clinicLostEnded: "You no longer have access to “\u2068{{from}}\u2069” or to any other clinic.",
        // The session ended too (e.g. a super admin removed from the platform's settings): log in again
        clinicLostSignedOut: "You no longer have access to “\u2068{{from}}\u2069”. Log in again to continue.",
    },
};

export default auth;
