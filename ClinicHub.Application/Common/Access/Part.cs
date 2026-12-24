namespace ClinicHub.Application.Common.Access;

/// <summary>
/// The pieces of a clinic's screens: the menu's items, then the lines of the setup page, both in the order they are shown.
/// The names and the order are fixed here (the SPA's copy: <c>features/foundation/contract/parts.ts</c>): a module hangs
/// its screen on one and never adds one. Each is released to a clinic on its own.
/// </summary>
public enum Part
{
    // The menu
    DayList,
    Patients,
    Cash,
    ClinicToday,
    Setup,

    // The setup page
    Staff,
    DoctorsHours,
    Services,
    Forms,
    ClinicProfile,
    Printouts,
    DrugsProtocolsDiagnoses,

    // Behind "More options"
    PaymentRules,
    MessagesAndBookingPage,
    BranchesAndShares,
    ClinicLook,
    PatientImport,
    DataDownload,
    ChangeHistory,
    MoreFeatures,
}
