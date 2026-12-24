using ClinicHub.Application.Common.Settings;
using ClinicHub.Infrastructure.Operations;
using Shouldly;

namespace ClinicHub.UnitTests.Operations;

/// <summary>The self-check's one file, in a real folder, while something else holds it (operations tech § Self-check).</summary>
[Trait("Area", "operations")]
public sealed class CheckedFilesTests : IDisposable
{
    private static readonly TimeSpan Patience = TimeSpan.FromSeconds(30);

    private readonly string folder = Directory.CreateTempSubdirectory("clinichub-check-").FullName;
    private readonly CheckedFiles files;

    public CheckedFilesTests() => files = new CheckedFiles(new AttachmentSettings { Physical = new AttachmentPhysicalSettings { RootPath = folder } });

    public void Dispose() => Directory.Delete(folder, recursive: true);

    private FileStream Held() => new(Path.Combine(folder, CheckedFiles.FileName), FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None);

    [Fact]
    [Trait("Case", "RUN-013")]
    public async Task A_file_held_for_a_moment_is_tried_again_and_works()
    {
        Task check;
        await using (Held())
        {
            // The first try is over when the call comes back
            check = files.TryAsync(CancellationToken.None);
            check.IsCompleted.ShouldBeFalse("it waits to try again");
        }

        await check.WaitAsync(Patience);
    }

    [Fact]
    [Trait("Case", "RUN-013")]
    public async Task A_file_that_stays_held_has_stopped_and_works_again_once_it_is_let_go()
    {
        await using (Held())
            await Should.ThrowAsync<IOException>(() => files.TryAsync(CancellationToken.None).WaitAsync(Patience));

        await files.TryAsync(CancellationToken.None).WaitAsync(Patience);
    }
}
