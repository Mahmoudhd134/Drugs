using ClinicHub.Application.Common.Access;

namespace ClinicHub.Application.Features.Access.Roles;

/// <summary>The groups of <see cref="PermissionWords"/>, in the order a role shows them.</summary>
public enum PermissionGroup
{
    Patients,
    Visit,
    Files,
    PrescriptionsAndPrintouts,
    BookingAndQueue,
    Clinic,
}

/// <summary>One permission in the clinic's words.</summary>
/// <param name="Name">The word's fixed name. In the SPA's texts it reads as its one key (<c>permissions.&lt;key&gt;</c>), but for the three older
/// words: <c>permissionWords.&lt;name&gt;</c>.</param>
/// <param name="Keys">The keys the code checks: one, but for the three older words that stand for several or for an older key.</param>
/// <param name="SuggestedFor">The ready roles that start with it (names of <see cref="DefaultRoles"/>).</param>
public sealed record PermissionWord(string Name, PermissionGroup Group, IReadOnlyList<string> Keys, IReadOnlyList<string> SuggestedFor);

/// <summary>
/// The base permissions as a clinic reads them, and the written map from those words to keys. The only place that says
/// which keys a word stands for and which ready role starts with it.
/// </summary>
public static class PermissionWords
{
    private const string O = DefaultRoles.Owner, M = DefaultRoles.Manager, D = DefaultRoles.Doctor,
        S = DefaultRoles.Secretary, A = DefaultRoles.Assistant;

    public static readonly IReadOnlyList<PermissionWord> All =
    [
        new("seesPatients", PermissionGroup.Patients, [Permissions.Patients.List], [O, M, D, S]),
        new("editsPatients", PermissionGroup.Patients, [Permissions.Patients.Edit], [O, M, D, S]),
        new("mergesPatients", PermissionGroup.Patients, [Permissions.Patients.Merge], [O, M]),
        new("importsPatients", PermissionGroup.Patients, [Permissions.Patients.Import], [O, M]),
        new("recordsConsent", PermissionGroup.Patients, [Permissions.Patients.Consent], [O, M, S]),

        new("preparesPatient", PermissionGroup.Visit, [Permissions.Visits.Prepare], [D, A]),
        new("readsVisit", PermissionGroup.Visit, [Permissions.Visits.Read], [D]),
        new("writesVisit", PermissionGroup.Visit, [Permissions.Visits.Write], [D]),
        new("allDoctorsVisits", PermissionGroup.Visit, [Permissions.Visits.AllDoctors], [D]),
        new("correctsVisit", PermissionGroup.Visit, [Permissions.Visits.Correct], [D]),
        new("addsDiagnoses", PermissionGroup.Visit, [Permissions.Visits.AddDiagnoses], [D]),
        new("approvesForms", PermissionGroup.Visit, [Permissions.Visits.ApproveForms], [D]),
        new("choosesForm", PermissionGroup.Visit, [Permissions.Visits.ChooseForm], [D]),

        new("uploadsFiles", PermissionGroup.Files, [Permissions.Files.Upload], [D, S, A]),
        new("seesFiles", PermissionGroup.Files, [Permissions.Files.Read], [D]),

        new("writesPrescriptions", PermissionGroup.PrescriptionsAndPrintouts, [Permissions.Prescriptions.Create], [D]),
        new("reprintsPrescriptions", PermissionGroup.PrescriptionsAndPrintouts, [Permissions.Prescriptions.Reprint], [D, A]),
        new("writesOtherPapers", PermissionGroup.PrescriptionsAndPrintouts, [Permissions.Prescriptions.OtherPapers], [D]),
        new("managesDrugs", PermissionGroup.PrescriptionsAndPrintouts,
            [Permissions.Drugs.List, Permissions.Drugs.Details, Permissions.Drugs.Create, Permissions.Drugs.Update, Permissions.Drugs.Delete], [D]),
        new("managesProtocols", PermissionGroup.PrescriptionsAndPrintouts,
            [Permissions.Protocols.List, Permissions.Protocols.Details, Permissions.Protocols.Create, Permissions.Protocols.Update, Permissions.Protocols.Delete], [D]),

        new("seesDayList", PermissionGroup.BookingAndQueue, [Permissions.Bookings.DayList], [O, M, D, S, A]),
        new("books", PermissionGroup.BookingAndQueue, [Permissions.Bookings.Edit], [O, M, D, S]),
        new("movesQueue", PermissionGroup.BookingAndQueue, [Permissions.Bookings.Queue], [O, M, D, S, A]),
        new("changesOrder", PermissionGroup.BookingAndQueue, [Permissions.Bookings.Order], [O, M, D, S]),
        new("recordsDoctorDelay", PermissionGroup.BookingAndQueue, [Permissions.Bookings.DoctorDelay], [O, M, D, S]),
        new("entersMissed", PermissionGroup.BookingAndQueue, [Permissions.Bookings.EnterMissed], [O, M, S]),
        new("goesPastFollowUp", PermissionGroup.BookingAndQueue, [Permissions.Bookings.PastFollowUp], [O, M, D]),
        new("setsDoctorsHours", PermissionGroup.BookingAndQueue, [Permissions.Bookings.DoctorsHours], [O, M]),

        new("editsServicePrices", PermissionGroup.Clinic, [Permissions.Clinic.ServicePrices], [O, M]),
        new("editsClinicDetails", PermissionGroup.Clinic, [Permissions.Clinic.Details], [O, M]),
        new("stopsStaffAccess", PermissionGroup.Clinic, [Permissions.Clinic.StaffAccess], [O, M]),
        new("seesAccessHistory", PermissionGroup.Clinic, [Permissions.Clinic.AccessHistory], [O, M]),
        new("downloadsData", PermissionGroup.Clinic, [Permissions.Clinic.DownloadData], [O]),
        new("seesDayNumbers", PermissionGroup.Clinic, [Permissions.Clinic.DayNumbers], [O, M]),
        new("sendsRequests", PermissionGroup.Clinic, [Permissions.Clinic.SendRequests], [O, M]),
    ];
}
