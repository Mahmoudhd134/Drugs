# Deploying ClinicHub to IIS (single website)

The app ships as **one ASP.NET Core site**. The backend serves:

- the React frontend from `wwwroot` (built by Vite)
- the API under `/api/v1`

Because the frontend calls the API with a **relative** URL (`/api/v1`), everything
runs on one origin — no CORS, no second site, no port juggling in production.

---

## A server from nothing, in order

1. Install PostgreSQL, version 15 or newer. Create an empty database and a user of its own that owns it. The app creates the tables at its first start.
2. Prepare the server: IIS and the Hosting Bundle (section 2).
3. Build the package (section 1), copy it, and create the app pool and the site (section 3).
4. Create the folder for attached files, outside the site, and give the app pool **Modify** on it (section 3, "Attached files").
5. Set the settings as environment variables in `web.config`, never in a file that goes into the repository:

   | Variable | |
   |---|---|
   | `ConnectionStrings__DefaultConnection` | The database |
   | `Auth__Jwt__SigningKey`, `Otp__HashKey` | Two different random secrets, at least 32 bytes each. Every copy has its own |
   | `Otp__Mode` | `Display`, the only one that works for now (section 3, "Login") |
   | `Attachments__Physical__RootPath` | The folder of step 4 |
   | `Platform__SuperAdminPhones__0` | The first platform administrator's mobile number. A change needs a restart, and a number taken out loses the platform at that restart |
   | `Deployment__IsTrialCopy` | `true` only for a trial copy (below). Leave it out everywhere else |

6. Set up HTTPS on the site: login doesn't work without it.
7. Start the site once: the tables, the empty template clinic and the platform administrator are created.
8. Load the shared drug catalog, once per database, from a machine that has the repository, Python 3.10 or later and psycopg 3 (`pip install "psycopg[binary]"`):

   ```powershell
   python data\drug-catalog\tools\load_catalog.py --connection "host=<server> port=5432 dbname=<database> user=<user> password=<password>"
   ```

   It runs in one transaction; a second run fails and changes nothing.
9. Sign in with the platform administrator's number and create the clinics.
10. Ask the self-check (below).

## A trial copy

A copy for trying things, with **invented data only**. The same package and the same steps, with these differences:

- `Deployment__IsTrialCopy=true`: a strip at the top of every page says that it is a trial copy, and what the server can't do yet gets a trial answer.
- Everything of its own: database, folder of attached files, both secrets, site and app pool. Never a copy of a real clinic's database or files.
- In `Display` mode anyone who can open the address can sign in with any number, so let only the people who try it reach the address, and use a number for the platform administrator that isn't used in a real copy.

A trial **clinic** is something else: a mark of one clinic inside a copy.

## Is it working? The self-check

The application checks itself every minute: it writes and reads back one row in the database and one small file, `self-check.txt`, in the folder of attached files. Ask for the last result, without a login:

```powershell
curl.exe -i https://<address>/api/v1/self-check
```

- **200** and `"works": true`: all is well.
- **503** and `"works": false`: `stopped` names what doesn't work, `data` (the database) or `files` (the folder: missing, or without the Modify permission).
- **503** with an empty `stopped`: there is no fresh result. The application started a moment ago, or its checks stopped; the last one is in `checkedAt`. Ask again after a minute.

`version` is the build that runs, with its commit. Asking never starts a check, so a monitoring tool may ask as often as it likes.

**Under IIS** the checks, and all other work without a user, run only while the application runs. IIS starts it at the first request and stops a pool nobody uses (20 minutes by default). To keep it running (from Microsoft's documentation, **not tried on a server yet**):

1. The Windows feature **Application Initialization** (*Turn Windows features on or off* → *Internet Information Services* → *World Wide Web Services* → *Application Development Features*).
2. The app pool's *Advanced Settings*: *Start Mode* **AlwaysRunning** and *Idle Time-out* **0**. Alone this starts only the worker process, not the application in it.
3. The site's *Advanced Settings*: *Preload Enabled* **True**.

After it, restart the pool, open nothing, wait two minutes, and ask the self-check: a 200 at the first question says that it works.

---

IIS names below (`ClinicHub` site, `ClinicHubPool`, `C:\inetpub\ClinicHub`) are suggestions; any
names work. A server set up before the rename (2026-10-14) may still use `Drags`/`DragsPool`.

## 1. Build the package (on your dev machine)

From the solution root (`D:\ClinicHub`):

```powershell
.\deploy.ps1
```

This builds the frontend into `ClinicHub.Api\wwwroot`, publishes the backend, and
produces a ready-to-copy folder: **`D:\ClinicHub\publish`**. When the web app's dependencies
changed since the last build it installs them first, so stop a running Vite dev server before it.

> The build is **self-contained** (the .NET runtime is bundled), so the old
> laptop does not need a matching .NET 9 runtime installed — only the IIS module
> (step 2). For a smaller, framework-dependent build run `.\deploy.ps1 -SelfContained $false`.

---

## 2. One-time server setup (on the old laptop)

1. **Enable IIS**
   Control Panel → *Turn Windows features on or off* → check **Internet Information Services**
   (include *Web Management Tools* → *IIS Management Console*).

2. **Install the ASP.NET Core Hosting Bundle**
   This installs the `AspNetCoreModuleV2` that lets IIS launch the app.
   Download: <https://dotnet.microsoft.com/download/dotnet/9.0> → *Hosting Bundle*.
   After installing, restart IIS: open an **admin** terminal and run `iisreset`.

---

## 3. Deploy the app

1. **Copy** the `publish` folder to the laptop, e.g. `C:\inetpub\ClinicHub`.

2. **Create an App Pool** (IIS Manager → *Application Pools* → *Add…*):
   - Name: `ClinicHubPool`
   - .NET CLR version: **No Managed Code**  ← required (the app runs out-of-CLR via the module)

3. **Create the Website** (IIS Manager → *Sites* → *Add Website…*):
   - Site name: `ClinicHub`
   - Application pool: `ClinicHubPool`
   - Physical path: `C:\inetpub\ClinicHub`
   - Binding: **http**, port `80` (or any free port, e.g. `8080`)

4. **Grant write permission** for logs:
   - Right-click `C:\inetpub\ClinicHub` → *Properties* → *Security* → *Edit* → *Add…*
   - Enter `IIS AppPool\ClinicHubPool`, give it **Modify**.

   Or via admin PowerShell:
   ```powershell
   icacls "C:\inetpub\ClinicHub" /grant "IIS AppPool\ClinicHubPool:(OI)(CI)M" /T
   ```

5. **Browse** to `http://localhost` (on the laptop) or `http://<laptop-ip>` from
   another device on the network.

**Database:** PostgreSQL 15 or newer (`SELECT version();` shows it). On an older one the app stops at startup, says so and changes nothing. Set the connection string on the server, e.g. an environment variable
`ConnectionStrings__DefaultConnection` (in `web.config` under `<environmentVariables>`).

**Attached files — the app won't start without this:** files live on the server's disk, in a folder of their own. Set
`Attachments__Physical__RootPath` (in `web.config` under `<environmentVariables>`, like the database) to an absolute folder **outside the site**, e.g. `C:\ClinicHubFiles` (one inside the site folder stops the app,
so files can never be served as static files or overwritten by an update). Create the folder and give the app pool **Modify** on it; the app stops at startup if it can't write there:

```powershell
New-Item -ItemType Directory -Force "C:\ClinicHubFiles"
icacls "C:\ClinicHubFiles" /grant "IIS AppPool\ClinicHubPool:(OI)(CI)M" /T
```

Deleted and replaced files stay on disk and there is no purge job, so this folder only grows. Back it up separately from the database.

**File size limit:** `Attachments:MaxFileSizeMb` (20 by default) and the per-module limits are in `appsettings.json`. IIS has its own limit of 30,000,000 bytes: a bigger
body gets IIS's HTML 404.13 before the app sees it, whatever the app's limit. For any limit above about 28 MB, raise it in `web.config` too:

```xml
<system.webServer>
  <security>
    <requestFiltering>
      <requestLimits maxAllowedContentLength="104857600" />
    </requestFiltering>
  </security>
</system.webServer>
```

**Content Security Policy:** none is set. One without inline scripts would stop the script of the first paint, which the build puts into `index.html`: allow that script by its hash.

**MediatR license:** the key is committed in `appsettings.json` (`MediatR:LicenseKey`; free community license for
companies under $5M yearly revenue, from luckypennysoftware.com). It **expires 2027-10-14**: renew it yearly. An
environment variable `MediatR__LicenseKey` overrides it; outside Development the app won't start if the key is empty.

**Login (M1.2) — the app won't start without these** (environment variables, never in `appsettings.json`):
`Auth__Jwt__SigningKey` and `Otp__HashKey` (random secrets, at least 32 bytes each). Also set the super
admins' phones `Platform__SuperAdminPhones__0`, `Platform__SuperAdminPhones__1`, … (the app starts without them, but
then nobody can create clinics; an invalid number stops it). Note: outside
Development the app starts only with **`Otp__Mode=Display`** (there is no SMS sender yet): login codes
are shown on screen, so anyone can log in as any phone. Fine for a demo or staging server, not for
real data. That includes the super admins' phones (the whole admin area: creating, suspending and deleting
clinics, managing their roles and staff, and the template clinic), so on a demo server use **throwaway super-admin
numbers** and no real data. Login also needs **HTTPS** (the refresh cookie is `Secure`): the http binding in step 3 is not
enough once login is deployed.
The schema is created automatically on first run via EF Core migrations; it starts with only the **empty
template clinic** and the super-admin users (the sample template content, the demo clinics and their 10 000 drugs
are seeded only in Development).

---

## Updating later

1. Check that the server's PostgreSQL is version 15 or newer; with an older one the app doesn't start after the update. Then run `.\deploy.ps1` again on your dev machine.
2. In IIS Manager, **Stop** the `ClinicHub` site (releases the running `.exe`).
3. Copy the new `publish` contents over the server folder (data lives in PostgreSQL and attached files in `Attachments__Physical__RootPath`, neither in this folder). **Keep the server's `web.config`** (leave the new one out of the copy) or re-apply its changes to the new one: `publish` holds a fresh default, so overwriting it silently loses the environment variables, and with them the database and the attachments folder (the app stops with 500.30), and the raised IIS limit (uploads get 404.13 again). The same goes for any setting edited in the server's `appsettings.json`.
4. **Start** the site, then ask the self-check: `version` shows the new build.

---

## Troubleshooting

- **HTTP 500.19 / 500.30** — Hosting Bundle not installed or IIS not reset.
  Install it, then `iisreset`.
- **HTTP 500.30 (app won't start)** — set `stdoutLogEnabled="true"` in `web.config`,
  create a `logs` folder in the site, restart, and read `logs\stdout*.log`.
- **Database errors** — check the PostgreSQL connection string and that the server can reach it.
- **An upload gets an HTML 404.13 page** — the body is over IIS's limit: see "File size limit" above.
- **Reach it from other PCs** — allow the port through Windows Firewall
  (`New-NetFirewallRule -DisplayName "ClinicHub" -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow`).
