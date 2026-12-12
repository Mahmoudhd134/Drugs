; Compiled by package.ps1 (ISCC /DOut=<desktop\out> /DActivationSecret=<base32>).
; The program goes to Program Files. The data folder is written only on the first install, so an update keeps the doctor's data.
; Every install, update included, asks for an activation code (the TOTP of ActivationSecret) and writes this PC's fingerprint;
; the launcher refuses to start without a fingerprint that matches the PC.

[Setup]
AppId={{7C1B6E2A-5D54-4C3F-9A36-2E9F4C8B1D70}
AppName=ClinicHub
AppVersion=1.0
DefaultDirName={autopf}\ClinicHub
DisableDirPage=yes
DisableProgramGroupPage=yes
OutputDir={#Out}\installer
OutputBaseFilename=ClinicHub-Setup
Compression=lzma2
SolidCompression=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=admin
UninstallDisplayIcon={app}\ClinicHub.Desktop.exe
SetupIconFile=ClinicHub.Desktop\app.ico
WizardSmallImageFile=icon\app-256.png
CloseApplications=yes

[Dirs]
Name: "{commonappdata}\ClinicHub"; Permissions: users-modify; Flags: uninsneveruninstall

[Files]
; First on purpose: with solid compression, extracting a file decompresses everything before it, and the activation page
; extracts this one while the window waits. Last, it took seconds of frozen window to reach it past the program and database.
Source: "activate.ps1"; Flags: dontcopy
Source: "{#Out}\app\*"; DestDir: "{app}"; Flags: recursesubdirs createallsubdirs ignoreversion
; createallsubdirs matters: PostgreSQL refuses a data folder without its empty folders
Source: "{#Out}\data\*"; DestDir: "{commonappdata}\ClinicHub"; Flags: recursesubdirs createallsubdirs ignoreversion uninsneveruninstall; Check: IsFirstInstall

[Icons]
Name: "{autodesktop}\ClinicHub"; Filename: "{app}\ClinicHub.Desktop.exe"
Name: "{autoprograms}\ClinicHub"; Filename: "{app}\ClinicHub.Desktop.exe"

[Run]
Filename: "{app}\ClinicHub.Desktop.exe"; Description: "Open ClinicHub"; Flags: nowait postinstall skipifsilent

[Code]
var
  FirstInstall: Boolean;
  ActivationPage: TInputQueryWizardPage;
  CheckingPage: TOutputMarqueeProgressWizardPage;

// Decided once, before any file is copied: the Check runs per file, and the folder exists after the first one
function InitializeSetup(): Boolean;
begin
  FirstInstall := not DirExists(ExpandConstant('{commonappdata}\ClinicHub\pgdata'));
  Result := True;
end;

function IsFirstInstall(): Boolean;
begin
  Result := FirstInstall;
end;

procedure InitializeWizard();
begin
  ActivationPage := CreateInputQueryPage(wpWelcome, 'Activation', 'Enter the activation code to install ClinicHub on this PC.',
    'The code is 6 digits and changes every 30 seconds. Ask the person who gave you this program for it.');
  ActivationPage.Add('Activation code:', False);
  CheckingPage := CreateOutputMarqueeProgressPage('Activation', 'Checking the activation code...');
end;

// PowerShell can take seconds to start on a fresh Windows. It runs without waiting on it (a wait freezes the window);
// activate.ps1 writes its exit code to a status file last, and this loop keeps the window alive until the file appears.
function RunActivation(const Code: String): Integer;
var
  StatusFile: String;
  Status: AnsiString;
  Started: Integer;
  Waited: Integer;
begin
  StatusFile := ExpandConstant('{tmp}\activation.status');
  DeleteFile(StatusFile);
  DeleteFile(ExpandConstant('{tmp}\activation'));
  // Shown first, so the window says what it is doing from the click on
  CheckingPage.Show;
  try
    if not FileExists(ExpandConstant('{tmp}\activate.ps1')) then
      ExtractTemporaryFile('activate.ps1');
    if not Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'),
      '-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "' + ExpandConstant('{tmp}\activate.ps1') + '"' +
      ' -Code "' + Code + '" -Secret "{#ActivationSecret}"' +
      ' -Out "' + ExpandConstant('{tmp}\activation') + '" -Status "' + StatusFile + '"',
      '', SW_HIDE, ewNoWait, Started) then
    begin
      Result := -1;
      Exit;
    end;

    Result := -2;
    Waited := 0;
    while (not FileExists(StatusFile)) and (Waited < 90000) do
    begin
      CheckingPage.Animate;
      Sleep(50);
      Waited := Waited + 50;
    end;
    if LoadStringFromFile(StatusFile, Status) then
      Result := StrToIntDef(Trim(Status), -3);
  finally
    CheckingPage.Hide;
  end;
end;

// The code is checked here, before anything is installed; the fingerprint waits in {tmp} until the files are in place
function NextButtonClick(CurPageID: Integer): Boolean;
var
  ResultCode: Integer;
begin
  Result := True;
  if CurPageID <> ActivationPage.ID then
    Exit;

  ResultCode := RunActivation(Trim(ActivationPage.Values[0]));
  if (ResultCode = 0) and FileExists(ExpandConstant('{tmp}\activation')) then
    Exit;
  Result := False;
  if ResultCode = 3 then
    MsgBox('The activation code is wrong or has expired. Check that this PC''s date and time are right, then try a new code.', mbError, MB_OK)
  else if ResultCode = -2 then
    MsgBox('Checking the code took too long. Try again.', mbError, MB_OK)
  else
    MsgBox('The activation could not be checked (code ' + IntToStr(ResultCode) + ').', mbError, MB_OK);
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssPostInstall then
    if not CopyFile(ExpandConstant('{tmp}\activation'), ExpandConstant('{commonappdata}\ClinicHub\activation'), False) then
      MsgBox('The activation could not be saved: ClinicHub will not start. Run the installer again.', mbError, MB_OK);
end;
