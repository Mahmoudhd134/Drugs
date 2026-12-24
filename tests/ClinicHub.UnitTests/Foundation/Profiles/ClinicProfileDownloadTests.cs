using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.UnitTests.TestSupport;
using Shouldly;

namespace ClinicHub.UnitTests.Foundation.Profiles;

/// <summary>The clinic's details in the clinic's data download.</summary>
[Trait("Area", "access")]
public class ClinicProfileDownloadTests
{
    [Fact]
    [Trait("Case", "CLIN-031")]
    public async Task The_download_has_the_two_names_the_phone_and_the_address_and_nothing_else()
    {
        var modules = await new ClinicInMemory().AskAsync<IPlaceReader, IReadOnlyList<AnnouncedByModule<DownloadPart>>>(reader =>
            reader.ReadByModuleAsync<IDownloadPart, NoQuestion, DownloadPart>(NoQuestion.Value, only: "clinic"));

        var module = modules.ShouldHaveSingleItem();
        module.Failed.ShouldBeFalse();
        var part = module.Answers.ShouldHaveSingleItem();
        part.FileName.ShouldNotBeNullOrWhiteSpace();
        part.Columns.Count.ShouldBe(4, string.Join(", ", part.Columns));
        part.Columns.ShouldBeUnique();
        part.Columns.Count(c => c.Contains("name", StringComparison.OrdinalIgnoreCase)).ShouldBe(2);
        part.Columns.Count(c => c.Contains("phone", StringComparison.OrdinalIgnoreCase)).ShouldBe(1);
        part.Columns.Count(c => c.Contains("address", StringComparison.OrdinalIgnoreCase)).ShouldBe(1);
        part.Documents.ShouldBeEmpty();
        part.HoldsDoctorsWords.ShouldBeFalse();
    }
}
