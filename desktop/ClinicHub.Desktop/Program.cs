using System.Diagnostics;
using Microsoft.VisualBasic;

namespace ClinicHub.Desktop;

internal static class Program
{
    [STAThread]
    private static void Main(string[] args)
    {
        using var instance = new Mutex(true, @"Local\ClinicHubDesktop", out var isFirstInstance);
        if (!isFirstInstance)
        {
            ActivateRunningInstance();
            return;
        }

        ApplicationConfiguration.Initialize();
        Application.Run(new MainForm(DesktopLayout.FromArgs(args)));
    }

    private static void ActivateRunningInstance()
    {
        var current = Environment.ProcessId;
        var running = Process.GetProcessesByName("ClinicHub.Desktop").FirstOrDefault(p => p.Id != current);
        if (running is null)
            return;
        try
        {
            Interaction.AppActivate(running.Id);
        }
        catch (ArgumentException)
        {
            // The window is not up yet: the first instance will show it
        }
    }
}
