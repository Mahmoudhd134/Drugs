using System.Text.Json;

namespace ClinicHub.Desktop;

/// <summary>Where the installed files and the clinic's data live. The data folder is an ASCII path on purpose: PostgreSQL can fail on a Windows user name in Arabic.</summary>
internal sealed record DesktopLayout(string AppFolder, string DataFolder)
{
    public string PgCtl => Path.Combine(AppFolder, "pgsql", "bin", "pg_ctl.exe");
    public string Api => Path.Combine(AppFolder, "api", "ClinicHub.Api.exe");
    public string PgData => Path.Combine(DataFolder, "pgdata");
    public string Attachments => Path.Combine(DataFolder, "attachments");
    public string Logs => Path.Combine(DataFolder, "logs");
    public string WebView => Path.Combine(DataFolder, "webview2");
    public string SettingsFile => Path.Combine(DataFolder, "desktop.json");
    public string ActivationFile => Path.Combine(DataFolder, "activation");

    /// <summary><c>--data &lt;folder&gt;</c> runs the app on another data folder (to try a package before building the installer).</summary>
    public static DesktopLayout FromArgs(string[] args)
    {
        var data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData), "ClinicHub");
        var flag = Array.IndexOf(args, "--data");
        if (flag >= 0 && flag + 1 < args.Length)
            data = Path.GetFullPath(args[flag + 1]);
        return new DesktopLayout(AppContext.BaseDirectory, data);
    }
}

/// <summary>The secrets and the super admin's phone of one package, written by package.ps1 next to the database.</summary>
internal sealed record DesktopSettings(string DatabasePassword, string JwtSigningKey, string OtpHashKey, string SuperAdminPhone)
{
    public static DesktopSettings Load(DesktopLayout layout) =>
        JsonSerializer.Deserialize<DesktopSettings>(File.ReadAllText(layout.SettingsFile))
        ?? throw new InvalidOperationException($"{layout.SettingsFile} is empty.");
}
