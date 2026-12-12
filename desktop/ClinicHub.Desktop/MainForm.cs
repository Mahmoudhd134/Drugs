using System.Diagnostics;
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
            await _services.StartAsync();
            await ShowAppAsync();
        }
        catch (Exception exception)
        {
            WriteError(exception);
            MessageBox.Show(this, $"تعذر تشغيل البرنامج.\nالتفاصيل في الفولدر:\n{_layout.Logs}", "ClinicHub",
                MessageBoxButtons.OK, MessageBoxIcon.Error, MessageBoxDefaultButton.Button1,
                MessageBoxOptions.RtlReading | MessageBoxOptions.RightAlign);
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
        if (!IsWebViewInstalled())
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

    private static bool IsWebViewInstalled()
    {
        try
        {
            return !string.IsNullOrEmpty(CoreWebView2Environment.GetAvailableBrowserVersionString());
        }
        catch (WebView2RuntimeNotFoundException)
        {
            return false;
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

    private void WriteError(Exception exception)
    {
        Directory.CreateDirectory(_layout.Logs);
        File.AppendAllText(Path.Combine(_layout.Logs, "desktop.log"), $"{DateTime.Now:u} {exception}{Environment.NewLine}");
    }
}
