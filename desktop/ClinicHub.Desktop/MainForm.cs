using System.Diagnostics;
using System.Globalization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace ClinicHub.Desktop;

internal sealed class MainForm : Form
{
    private readonly DesktopLayout _layout;
    private readonly AppServices _services;
    private readonly Label _status;
    private bool _stopping;
    private bool _stopped;

    public MainForm(DesktopLayout layout)
    {
        _layout = layout;
        _services = new AppServices(layout);
        Text = "ClinicHub";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        RightToLeft = RightToLeft.Yes;
        WindowState = FormWindowState.Maximized;
        MinimumSize = new Size(900, 600);
        _status = new Label
        {
            Text = "جاري تشغيل البرنامج...",
            Dock = DockStyle.Fill,
            TextAlign = ContentAlignment.MiddleCenter,
            Font = new Font("Segoe UI", 16),
        };
        Controls.Add(_status);
    }

    protected override async void OnShown(EventArgs e)
    {
        base.OnShown(e);
        if (!IsActivated())
        {
            MessageBox.Show(this, "البرنامج مش متفعّل على الجهاز ده.\nسطّب البرنامج من جديد بكود التفعيل.", "ClinicHub",
                MessageBoxButtons.OK, MessageBoxIcon.Stop, MessageBoxDefaultButton.Button1,
                MessageBoxOptions.RtlReading | MessageBoxOptions.RightAlign);
            _stopped = true;
            Close();
            return;
        }
        try
        {
            WriteLog($"Starting on {Environment.OSVersion}, culture {CultureInfo.CurrentCulture.Name}, WebView2 {WebViewVersion() ?? "not installed"}");
            await _services.StartAsync();
            WriteLog("PostgreSQL and the API are up");
            await ShowAppAsync();
            WriteLog("The app is open");
        }
        catch (Exception exception)
        {
            WriteError(exception);
            MessageBox.Show(this, $"تعذر تشغيل البرنامج.\n{exception.Message}\n\nهيفتحلك دلوقتي فولدر التفاصيل:\n{_layout.Logs}", "ClinicHub",
                MessageBoxButtons.OK, MessageBoxIcon.Error, MessageBoxDefaultButton.Button1,
                MessageBoxOptions.RtlReading | MessageBoxOptions.RightAlign);
            // Opened for the user: ProgramData is a hidden folder, so the path alone is hard to follow
            Process.Start(new ProcessStartInfo(_layout.Logs) { UseShellExecute = true });
            Close();
        }
    }

    /// <summary>Checked before PostgreSQL or the API starts. A failure to read the machine counts as not activated.</summary>
    private bool IsActivated()
    {
        try
        {
            return MachineFingerprint.IsActivated(_layout);
        }
        catch (Exception exception)
        {
            WriteError(exception);
            return false;
        }
    }

    private async Task ShowAppAsync()
    {
        if (WebViewVersion() is null)
        {
            // Edge is on every supported Windows even where the WebView2 runtime is missing
            Process.Start(new ProcessStartInfo(AppServices.AppUri.AbsoluteUri) { UseShellExecute = true });
            _status.Text = "البرنامج مفتوح في المتصفح.\nاقفل الشباك ده لما تخلص شغل.";
            WindowState = FormWindowState.Normal;
            return;
        }

        var environment = await CoreWebView2Environment.CreateAsync(userDataFolder: _layout.WebView);
        var web = new WebView2 { Dock = DockStyle.Fill };
        Controls.Add(web);
        await web.EnsureCoreWebView2Async(environment);
        web.CoreWebView2.Settings.AreDevToolsEnabled = false;
        web.CoreWebView2.Navigate(AppServices.AppUri.AbsoluteUri);
        web.BringToFront();
        _status.Visible = false;
    }

    private static string? WebViewVersion()
    {
        try
        {
            var version = CoreWebView2Environment.GetAvailableBrowserVersionString();
            return string.IsNullOrEmpty(version) ? null : version;
        }
        catch (WebView2RuntimeNotFoundException)
        {
            return null;
        }
    }

    protected override async void OnFormClosing(FormClosingEventArgs e)
    {
        base.OnFormClosing(e);
        // At a Windows shutdown there is no time to wait: PostgreSQL recovers by itself at the next start
        if (_stopped || e.CloseReason == CloseReason.WindowsShutDown)
            return;

        e.Cancel = true;
        if (_stopping)
            return;
        _stopping = true;
        Hide();
        try
        {
            await _services.StopAsync();
        }
        catch (Exception exception)
        {
            WriteError(exception);
        }
        _stopped = true;
        Close();
    }

    private void WriteError(Exception exception) => WriteLog(exception.ToString());

    private void WriteLog(string text)
    {
        Directory.CreateDirectory(_layout.Logs);
        File.AppendAllText(Path.Combine(_layout.Logs, "desktop.log"), string.Create(CultureInfo.InvariantCulture, $"{DateTime.Now:u} {text}{Environment.NewLine}"));
    }
}
