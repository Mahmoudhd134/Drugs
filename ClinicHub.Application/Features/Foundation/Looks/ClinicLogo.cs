using System.Globalization;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Common.Settings;
using ClinicHub.Application.Features.Attachments.Contract;

namespace ClinicHub.Application.Features.Foundation.Looks;

/// <summary>A clinic's logo: an attachment whose owner is the clinic itself.</summary>
public static class ClinicLogo
{
    /// <summary>The same answer for a logo that is missing, a former one, another clinic's, and in a clinic that has no look.</summary>
    public static readonly Error NotFound = new(CommonErrors.NotFound.Code, "The file does not exist.", ErrorType.NotFound);

    public static AttachmentOwner OwnerOf(int clinicId) =>
        new(AttachmentModules.ClinicLogo, clinicId.ToString(CultureInfo.InvariantCulture));
}
