namespace ClinicHub.Application.Common.Access;

/// <summary>
/// The features a clinic can have. <see cref="Base"/> belongs to every clinic and is never closed; every other one is sold
/// (<see cref="FeatureExtensions.IsSold"/>). Every permission and every act belongs to one of them.
/// </summary>
public enum Feature
{
    Base,
    Payments,
    Messages,
    OnlineBooking,
    PatientPage,
    FormBuilder,
    Services,
    StaffAndPermissions,
    PrintoutDesigner,
    OwnerReports,
    DoctorShares,
    SessionPackages,
    Branches,
    ClinicLook,
}

public static class FeatureExtensions
{
    public static bool IsSold(this Feature feature) => feature != Feature.Base;
}
