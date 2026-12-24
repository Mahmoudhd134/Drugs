using ClinicHub.Application.Common.Settings;
using ClinicHub.Application.Features.Operations.SelfCheck;

namespace ClinicHub.Infrastructure.Operations;

/// <summary>One file, always the same, in the attachments' folder, beside the folders the attachments use.</summary>
public sealed class CheckedFiles(AttachmentSettings settings) : ICheckedPart
{
    public const string FileName = "self-check.txt";

    public CheckedPart Part => CheckedPart.Files;

    public async Task TryAsync(CancellationToken cancellationToken)
    {
        var path = Path.Combine(settings.Physical.RootPath, FileName);
        var value = Guid.NewGuid().ToString();
        await File.WriteAllTextAsync(path, value, cancellationToken);
        if (await File.ReadAllTextAsync(path, cancellationToken) != value)
            throw new InvalidOperationException("The self-check's file isn't what was written.");
    }
}
