using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Profiles;

/// <summary>What is missing in the clinic's details before it is handed over: none of it blocks.</summary>
internal sealed class ClinicProfileLeft(IClinicProfile details) : ISetupLeft
{
    public async Task<IReadOnlyList<SetupLeft>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken)
    {
        var written = (await details.GetAsync(cancellationToken)).Data;
        var left = new List<SetupLeft>();
        if (written.ShortName is null)
            left.Add(Missing("clinicProfile.line.shortNameMissing"));
        if (written.Phone is null)
            left.Add(Missing("clinicProfile.line.phoneMissing"));
        return left;
    }

    private static SetupLeft Missing(string sentence) => new(new Sentence(sentence), "/clinic-profile", BlocksHandover: false);
}
