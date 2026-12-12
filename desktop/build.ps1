<#
.SYNOPSIS
    Builds the program files of the desktop app into desktop\out\app. No database is involved here.
.DESCRIPTION
    The app itself is not changed: deploy.ps1 builds it as for IIS, and this script copies the result next to the
    launcher and a trimmed copy of PostgreSQL. Next step: package.ps1.
#>
param(
    [string]$PostgresFolder = "C:\Program Files\PostgreSQL\18",
    # The base32 TOTP secret, kept outside the repository: the launcher checks this PC's fingerprint with it
    [string]$ActivationSecretFile = (Join-Path $env:USERPROFILE ".clinichub\totp.secret")
)

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$out = Join-Path $PSScriptRoot "out\app"

if (-not (Test-Path (Join-Path $PostgresFolder "bin\postgres.exe"))) { throw "PostgreSQL not found in $PostgresFolder" }
if (-not (Test-Path $ActivationSecretFile)) { throw "The activation secret is not in $ActivationSecretFile." }
$activationSecret = (Get-Content $ActivationSecretFile -Raw).Trim()
if ($activationSecret -notmatch '^[A-Z2-7]{16,}$') { throw "$ActivationSecretFile does not hold a base32 secret." }

Write-Host "==> 1/4  Building the app (deploy.ps1)" -ForegroundColor Cyan
& (Join-Path $root "deploy.ps1")

Write-Host "==> 2/4  Publishing the launcher" -ForegroundColor Cyan
if (Test-Path $out) { Remove-Item $out -Recurse -Force }
dotnet publish (Join-Path $PSScriptRoot "ClinicHub.Desktop\ClinicHub.Desktop.csproj") -c Release -r win-x64 --self-contained true -o $out "-p:ActivationSecret=$activationSecret"
if ($LASTEXITCODE -ne 0) { throw "dotnet publish failed" }

Write-Host "==> 3/4  Copying the app" -ForegroundColor Cyan
Copy-Item (Join-Path $root "publish") (Join-Path $out "api") -Recurse
Get-ChildItem $out -Recurse -Filter *.pdb | Remove-Item -Force

Write-Host "==> 4/4  Copying PostgreSQL" -ForegroundColor Cyan
$pg = Join-Path $out "pgsql"
foreach ($folder in "bin", "lib", "share") { New-Item -ItemType Directory -Force (Join-Path $pg $folder) | Out-Null }
foreach ($exe in "postgres", "pg_ctl", "initdb", "pg_dump", "pg_restore", "psql") {
    Copy-Item (Join-Path $PostgresFolder "bin\$exe.exe") (Join-Path $pg "bin")
}
Copy-Item (Join-Path $PostgresFolder "bin\*.dll") (Join-Path $pg "bin")
Copy-Item (Join-Path $PostgresFolder "lib\*.dll") (Join-Path $pg "lib")
Get-ChildItem (Join-Path $PostgresFolder "share") | Where-Object { $_.Name -notin "doc", "locale" } |
    Copy-Item -Destination (Join-Path $pg "share") -Recurse
# The PostgreSQL installer puts these in System32; a clean Windows may not have them
foreach ($dll in "vcruntime140.dll", "vcruntime140_1.dll", "msvcp140.dll") {
    Copy-Item (Join-Path $env:SystemRoot "System32\$dll") (Join-Path $pg "bin")
}

$mb = [math]::Round((Get-ChildItem $out -Recurse -File | Measure-Object Length -Sum).Sum / 1MB)
Write-Host "Done: $out ($mb MB). Next: .\package.ps1 once the doctor's database is ready." -ForegroundColor Green
