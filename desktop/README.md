# ClinicHub desktop package

Turns the app, unchanged, into one installer for a single doctor on a single Windows PC that has no .NET and no PostgreSQL.
Nothing here is part of `ClinicHub.sln` or the CI tiers.

| On the doctor's PC | Where |
|---|---|
| Launcher (`ClinicHub.Desktop`, WebView2 window), API, PostgreSQL | `C:\Program Files\ClinicHub` |
| Database, attached files, secrets, logs | `C:\ProgramData\ClinicHub` |

The launcher starts PostgreSQL (port 55432) and the API (`http://localhost:55480`), both on this PC only, and stops them
when the window closes. The API gets its settings from environment variables; login is the app's own (phone + the code
shown on screen).

## Activation

The installer asks for an activation code before it installs anything: the 6-digit TOTP of one secret that only you hold,
shown by your authenticator app. A code up to a minute early or late passes, for a clock that is a little off. On a good
code it writes this PC's fingerprint (an HMAC of the motherboard's UUID, else its serial number, else Windows' machine ID,
with the secret) to `C:\ProgramData\ClinicHub\activation`. The launcher computes it again at every start and starts
nothing if it differs, so the program copied to another PC doesn't run there. Installing again on the same PC asks for a
new code and keeps the data; a new motherboard needs that reinstall.

The secret is one for every package, in `%USERPROFILE%\.clinichub\totp.secret`, never in the repository; build.ps1 puts it
in the launcher and package.ps1 in the installer. `totp-authenticator.txt` next to it has the key to add to the app once.
Anyone who takes the secret out of the installer or the launcher can activate any PC: this stops copying, not reverse
engineering. `activate.ps1` and `MachineFingerprint.cs` read the machine ID the same way: change them together.

## Steps

1. Prepare the doctor's database on your local PostgreSQL: the clinic, the doctor as its owner, the print template.
2. Build the program files (needs PostgreSQL 18 in `C:\Program Files\PostgreSQL\18`, Node, the .NET SDK):

   ```powershell
   .\build.ps1
   ```

3. Package it (needs Inno Setup 6). The database is only read:

   ```powershell
   .\package.ps1 -Database <your database> -SuperAdminPhone <your phone>
   ```

   `-SkipInstaller` stops before the installer, to try it: `out\app\ClinicHub.Desktop.exe --data out\data`. The
   launcher needs an activation file there first:
   `.\activate.ps1 -Code <code> -Secret (Get-Content $env:USERPROFILE\.clinichub\totp.secret) -Out out\data\activation`.

Give the doctor `out\installer\ClinicHub-Setup.exe`, and the phone number of their owner account.

## Good to know

- `desktop.json` in the data folder holds this package's secrets: one package per doctor, don't share the installer.
- Installing again updates the program and keeps the data; new migrations run when the app next opens. Uninstalling keeps the data.
- The package uses PostgreSQL 18. A later major version can't open this data folder without an upgrade step.
- There is no automatic backup: copy `C:\ProgramData\ClinicHub` with the app closed.
