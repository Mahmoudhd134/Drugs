using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Profiles;

/// <summary>What the clinic's details say on their line of the setup page.</summary>
internal sealed class ClinicProfileLine(IClinicProfile details) : ISetupLine
{
    public async Task<IReadOnlyList<SetupLineState>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken)
    {
        var written = (await details.GetAsync(cancellationToken)).Data;
        var missing = (written.ShortName, written.Phone) switch
        {
            (null, null) => "bothMissing",
            (null, _) => "shortNameMissing",
            (_, null) => "phoneMissing",
            _ => null,
        };
        return [new SetupLineState(new Sentence("clinicProfile.line.state"), missing is null ? null : new Sentence($"clinicProfile.line.{missing}"))];
    }
}
