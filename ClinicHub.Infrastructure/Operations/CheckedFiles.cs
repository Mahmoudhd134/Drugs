using ClinicHub.Application.Common.Settings;
using ClinicHub.Application.Features.Operations.SelfCheck;

namespace ClinicHub.Infrastructure.Operations;

/// <summary>One file, always the same, in the attachments' folder, beside the folders the attachments use.</summary>
public sealed class CheckedFiles(AttachmentSettings settings) : ICheckedPart
{
    public const string FileName = "self-check.txt";

    private const int Tries = 3;
    private static readonly TimeSpan BetweenTries = TimeSpan.FromMilliseconds(500);

    public CheckedPart Part => CheckedPart.Files;

    public async Task TryAsync(CancellationToken cancellationToken)
    {
        for (var left = Tries - 1; ; left--)
            try
            {
                await TryOnceAsync(cancellationToken);
                return;
            }
            catch (IOException) when (left > 0)
            {
                // A backup, a scanner or another running copy may hold the file for a moment
                await Task.Delay(BetweenTries, cancellationToken);
            }
    }

    private async Task TryOnceAsync(CancellationToken cancellationToken)
    {
        var path = Path.Combine(settings.Physical.RootPath, FileName);
        var value = Guid.NewGuid().ToString();
        await File.WriteAllTextAsync(path, value, cancellationToken);
        if (await File.ReadAllTextAsync(path, cancellationToken) != value)
            throw new IOException("The self-check's file isn't what was written.");
    }
}
