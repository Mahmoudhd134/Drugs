using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Platform.Contract;

namespace ClinicHub.Application.Features.Foundation.Profiles;

/// <summary>The clinic's details as a thing that is saved in pieces, and as its page reads it.</summary>
internal static class ClinicDetails
{
    public const string ShortName = "shortName", Phone = "phone", Address = "address";

    public static readonly Subject Subject = new("clinic", "details");

    public static async Task<Result<ClinicProfileDto>> ReadPageAsync(ICurrentClinic clinic, IClinicProfile details, ISavedChanges saved,
        CancellationToken cancellationToken)
    {
        // The numbers first: a change saved between the two reads then shows its value with the number before it, which is refused, never the old value with
        // the new number, which would write over it
        var numbers = await saved.LastAsync(Subject, cancellationToken);
        var written = await details.GetAsync(cancellationToken);
        if (!written.IsSuccess)
            return written.Error;
        return new ClinicProfileDto((await clinic.GetAsync(cancellationToken)).Name, written.Data.ShortName, written.Data.Phone, written.Data.Address,
            new ProfileNumbers(numbers.GetValueOrDefault(ShortName), numbers.GetValueOrDefault(Phone), numbers.GetValueOrDefault(Address)));
    }
}
