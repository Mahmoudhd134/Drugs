using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.UnitTests.TestSupport;
using Shouldly;

namespace ClinicHub.UnitTests.Access.StaffMembers;

/// <summary>The staff in the clinic's data download.</summary>
[Trait("Area", "access")]
public class StaffDownloadTests
{
    [Fact]
    [Trait("Case", "STF-023")]
    public async Task The_download_has_a_table_of_the_staff_without_what_one_signs_in_with_and_without_a_doctors_words()
    {
        var modules = await new ClinicInMemory().AskAsync<IPlaceReader, IReadOnlyList<AnnouncedByModule<DownloadPart>>>(reader =>
            reader.ReadByModuleAsync<IDownloadPart, NoQuestion, DownloadPart>(NoQuestion.Value));

        var part = modules.Where(m => !m.Failed).SelectMany(m => m.Answers).Where(p => p.FileName == "staff.csv").ShouldHaveSingleItem();
        foreach (var column in new[] { "name", "phone", "jobs", "seesPatients", "state", "addedAt", "stoppedAt" }) part.Columns.ShouldContain(column);
        part.Columns.ShouldBeUnique();
        foreach (var secret in new[] { "pin", "code", "secret", "password" })
            part.Columns.ShouldAllBe(column => !column.Contains(secret, StringComparison.OrdinalIgnoreCase), "never what one signs in with");
        part.Documents.ShouldBeEmpty();
        part.HoldsDoctorsWords.ShouldBeFalse();
    }
}
