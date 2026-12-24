using System.Globalization;
using ClinicHub.Application.Common.Settings;
using ClinicHub.Application.Features.Attachments.Contract;

namespace ClinicHub.Application.Features.Foundation.Looks;

/// <summary>A clinic's logo: an attachment whose owner is the clinic itself.</summary>
public static class ClinicLogo
{
    public static AttachmentOwner OwnerOf(int clinicId) =>
        new(AttachmentModules.ClinicLogo, clinicId.ToString(CultureInfo.InvariantCulture));
}
