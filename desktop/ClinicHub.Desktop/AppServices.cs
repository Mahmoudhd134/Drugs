using System.ComponentModel;
using System.Diagnostics;

namespace ClinicHub.Desktop;

/// <summary>Starts and stops the bundled PostgreSQL and the unchanged ClinicHub API, configured only through environment variables.</summary>
internal sealed class AppServices(DesktopLayout layout)
{
    private const int PostgresPort = 55432;
    private const int ApiPort = 55480;
    private const long MaxPostgresLogBytes = 10 * 1024 * 1024;
    private static readonly TimeSpan ApiStartTimeout = TimeSpan.FromMinutes(3);

    // localhost, not 127.0.0.1: the docs and the Secure refresh cookie rely on browsers trusting http://localhost
    public static readonly Uri AppUri = new($"http://localhost:{ApiPort}/");

    private Process? _api;
    private TextWriter? _apiLog;
    private bool _postgresStarted;

    public async Task StartAsync()
    {
        var settings = DesktopSettings.Load(layout);
        Directory.CreateDirectory(layout.Logs);
        StopLeftoverApi();
        await StartPostgresAsync();
        StartApi(settings);
        await WaitForApiAsync();
    }

    public async Task StopAsync()
    {
        if (_api is { HasExited: false })
        {
            _api.Kill(entireProcessTree: true);
            await _api.WaitForExitAsync();
        }
        if (_postgresStarted)
            await RunPgCtlAsync("stop", "-D", layout.PgData, "-m", "fast", "-w");
    }

    /// <summary>After a crash of this program its API may still hold the port. Only this install's copy is stopped, never a developer's API.</summary>
    private void StopLeftoverApi()
    {
        foreach (var process in Process.GetProcessesByName("ClinicHub.Api"))
        {
            using (process)
            {
                try
                {
                    if (!string.Equals(process.MainModule?.FileName, layout.Api, StringComparison.OrdinalIgnoreCase))
                        continue;
                    process.Kill(entireProcessTree: true);
                    process.WaitForExit();
                }
                catch (Win32Exception)
                {
                    // Another user's process: not ours
                }
            }
        }
    }

    private async Task StartPostgresAsync()
    {
        const int notRunning = 3;
        _postgresStarted = true;
        if (await RunPgCtlRawAsync("status", "-D", layout.PgData) != notRunning)
            return;

        var log = Path.Combine(layout.Logs, "postgres.log");
        if (File.Exists(log) && new FileInfo(log).Length > MaxPostgresLogBytes)
            File.Delete(log);
        await RunPgCtlAsync("start", "-D", layout.PgData, "-w", "-t", "120", "-l", log,
            "-o", $"-p {PostgresPort} -c listen_addresses=127.0.0.1");
    }

    private void StartApi(DesktopSettings settings)
    {
        var info = new ProcessStartInfo(layout.Api)
        {
            WorkingDirectory = Path.GetDirectoryName(layout.Api),
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
        };
        info.Environment["ASPNETCORE_ENVIRONMENT"] = "Production";
        info.Environment["ASPNETCORE_URLS"] = AppUri.AbsoluteUri;
        info.Environment["ConnectionStrings__DefaultConnection"] =
            $"Host=127.0.0.1;Port={PostgresPort};Database=clinichub;Username=clinichub;Password={settings.DatabasePassword}";
        info.Environment["Auth__Jwt__SigningKey"] = settings.JwtSigningKey;
        info.Environment["Otp__HashKey"] = settings.OtpHashKey;
        info.Environment["Otp__Mode"] = "Display";
        info.Environment["Attachments__Physical__RootPath"] = layout.Attachments;
        info.Environment["Platform__SuperAdminPhones__0"] = settings.SuperAdminPhone;

        _apiLog = TextWriter.Synchronized(new StreamWriter(Path.Combine(layout.Logs, "api.log"), append: false) { AutoFlush = true });
        _api = Process.Start(info) ?? throw new InvalidOperationException("The API did not start.");
        _api.OutputDataReceived += (_, e) => WriteApiLog(e.Data);
        _api.ErrorDataReceived += (_, e) => WriteApiLog(e.Data);
        _api.BeginOutputReadLine();
        _api.BeginErrorReadLine();
    }

    private void WriteApiLog(string? line)
    {
        if (line is not null)
            _apiLog?.WriteLine(line);
    }

    /// <summary>The first start after an update also runs the new migrations, so this waits longer than a normal start needs.</summary>
    private async Task WaitForApiAsync()
    {
        using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(5) };
        var probe = new Uri(AppUri, "api/v1/auth/otp/mode");
        var deadline = DateTime.UtcNow + ApiStartTimeout;
        while (DateTime.UtcNow < deadline)
        {
            if (_api!.HasExited)
                throw new InvalidOperationException($"The API stopped at startup with code {_api.ExitCode}.");
            try
            {
                using var response = await http.GetAsync(probe);
                if (response.IsSuccessStatusCode)
                    return;
            }
            catch (Exception e) when (e is HttpRequestException or TaskCanceledException)
            {
                // Not listening yet
            }
            await Task.Delay(TimeSpan.FromMilliseconds(500));
        }
        throw new TimeoutException("The API did not answer in time.");
    }

    private async Task RunPgCtlAsync(params string[] arguments)
    {
        var exitCode = await RunPgCtlRawAsync(arguments);
        if (exitCode != 0)
            throw new InvalidOperationException($"pg_ctl {arguments[0]} failed with code {exitCode}.");
    }

    /// <summary>pg_ctl's output is not redirected: PostgreSQL inherits the handles and a read would wait until the server stops.</summary>
    private async Task<int> RunPgCtlRawAsync(params string[] arguments)
    {
        var info = new ProcessStartInfo(layout.PgCtl) { UseShellExecute = false, CreateNoWindow = true };
        foreach (var argument in arguments)
            info.ArgumentList.Add(argument);
        using var process = Process.Start(info) ?? throw new InvalidOperationException("pg_ctl did not start.");
        await process.WaitForExitAsync();
        return process.ExitCode;
    }
}
